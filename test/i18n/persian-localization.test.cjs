const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const languageDir = 'front/php/templates/language';
const plugins = [
  'ui_settings', 'set_password', 'nmap_scan', 'arp_scan', 'avahi_scan',
  'internet_ip', 'website_monitor', 'maintenance', 'dhcp_leases',
  'nslookup_scan', 'pihole_scan', 'unifi_import', 'csv_backup',
  '_publisher_ntfy', '_publisher_email', 'internet_speedtest',
  'wake_on_lan', '_publisher_telegram', '_publisher_webhook', '_publisher_apprise', 'vendor_update',
  'icmp_scan', 'dig_scan', 'ipneigh', '_publisher_mqtt', 'db_cleanup',
  '_publisher_pushover', '_publisher_pushsafer', 'nbtscan_scan', 'nmap_dev_scan', 'dockerdisc',
  'asuswrt_import', 'fritzbox', 'mikrotik_scan', 'auth_ldap', 'snmp_discovery', 'freebox',
  'workflows', 'custom_props', 'dhcp_servers'
];

const tokens = value => (value.match(/<[^>]*>|&(?:#\d+|[a-zA-Z]+);|_[A-Z]+_|%(?:\d+\$)?[sdif]|\{\{[^}]+\}\}/g) || [])
  .filter(token => token !== '&#39;');
const codeLiterals = value => [...value.matchAll(/<code>(.*?)<\/code>/g)].map(match => match[1]);

function checkTranslation(source, translated, location) {
  assert.equal(typeof translated, 'string', location);
  assert.ok(translated.trim(), location + ': empty translation');
  assert.deepEqual(tokens(translated), tokens(source), location + ': markup or placeholder mismatch');
  assert.deepEqual(codeLiterals(translated), codeLiterals(source), location + ': changed code literal');
  assert.ok(!/[\u202A-\u202E\u2066-\u2069]/u.test(translated), location + ': unexpected bidi control');
}

test('Persian core locale matches the English key set and preserves literals', () => {
  const en = read(languageDir + '/en_us.json');
  const fa = read(languageDir + '/fa_fa.json');
  assert.deepEqual(Object.keys(fa).sort(), Object.keys(en).sort());
  for (const [key, source] of Object.entries(en)) {
    checkTranslation(source, fa[key], key);
  }
  assert.equal(fa.Presence_CalHead_lang, 'fa');
});

function visitLocalized(node, location, onEntry) {
  if (Array.isArray(node)) {
    node.forEach((value, index) => visitLocalized(value, location + '/' + index, onEntry));
    return;
  }
  if (!node || typeof node !== 'object') return;
  for (const key of node.localized || []) {
    if (!Array.isArray(node[key])) continue;
    const source = node[key].find(entry => entry.language_code === 'en_us');
    if (!source) continue;
    const translated = node[key].filter(entry => entry.language_code === 'fa_fa');
    onEntry(source, translated, location + '/' + key);
  }
  for (const [key, value] of Object.entries(node)) {
    if (value && typeof value === 'object') visitLocalized(value, location + '/' + key, onEntry);
  }
}

for (const plugin of plugins) {
  test('Persian plugin locale: ' + plugin, () => {
    const config = read('server/plugins/' + plugin + '/config.json');
    let count = 0;
    visitLocalized(config, plugin, (source, translated, location) => {
      assert.equal(translated.length, 1, location + ': missing or duplicate locale');
      checkTranslation(source.string, translated[0].string, location);
      count++;
    });
    assert.ok(count > 0, plugin + ': no localized entries found');
  });
}
