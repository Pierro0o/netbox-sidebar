const DEFAULT_NETBOX_HOSTNAME = '*.netboxapp.com';

function validNetBoxHostname(pattern) {
  return /^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*netboxapp\.com$/.test(pattern);
}

function matchesNetBoxHostname(hostname, pattern) {
  if (!validNetBoxHostname(pattern)) return false;
  return pattern.startsWith('*.')
    ? hostname.endsWith(pattern.slice(1))
    : hostname === pattern;
}
