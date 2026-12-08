(async () => {
  const { hostnamePattern } = await chrome.storage.sync.get({
    hostnamePattern: DEFAULT_NETBOX_HOSTNAME,
  });
  if (!matchesNetBoxHostname(location.hostname, hostnamePattern)) return;
  document.documentElement.classList.add('netbox-sidebar-enabled');

  const menu = document.querySelector('#sidebar-menu');
  const navigation = menu?.querySelector(':scope > .navbar-nav');
  if (!navigation) return;

  const search = document.createElement('div');
  search.id = 'netbox-sidebar-search';
  search.setAttribute('role', 'search');
  search.setAttribute('aria-label', 'NetBox navigation');

  const input = document.createElement('input');
  input.type = 'search';
  input.className = 'form-control';
  input.placeholder = 'Find a menu item…';
  input.setAttribute('aria-label', 'Find a menu item');
  input.setAttribute('aria-controls', 'netbox-sidebar-results');
  input.autocomplete = 'off';

  const results = document.createElement('div');
  results.id = 'netbox-sidebar-results';
  results.hidden = true;
  search.append(input, results);
  navigation.before(search);

  function readMenu() {
    const entries = [];
    for (const section of navigation.querySelectorAll(':scope > .nav-item.dropdown')) {
      const toggle = section.querySelector(':scope > .nav-link');
      if (!toggle) continue;
      const sectionName = toggle.textContent.trim();
      const sectionPath = [sectionName];
      entries.push({ path: sectionPath, toggle, target: toggle });

      for (const column of section.querySelectorAll('.dropdown-menu-column')) {
        let groupPath = sectionPath;
        for (const row of column.children) {
          if (row.matches('.text-uppercase')) {
            groupPath = [...sectionPath, row.textContent.trim()];
            entries.push({ path: groupPath, toggle, target: row });
            continue;
          }

          const link = row.querySelector(':scope > a[href].flex-fill');
          if (link && link.origin === location.origin) {
            entries.push({ path: [...groupPath, link.textContent.trim()], href: link.href });
          }
        }
      }
    }
    return entries;
  }

  function render() {
    results.replaceChildren();
    const query = input.value.trim().toLowerCase();
    results.hidden = !query;
    if (!query) return;

    const terms = query.split(/\s+/);
    const matches = readMenu().filter(({ path }) =>
      terms.every(term => path.join(' ').toLowerCase().includes(term))
    );
    // Put matches on the item name before matches inherited from its parent.
    function rank({ path }) {
      const label = path.at(-1).toLowerCase();
      if (label === query) return 0;
      if (label.startsWith(query)) return 1;
      return terms.every(term => label.includes(term)) ? 2 : 3;
    }
    matches.sort((first, second) =>
      rank(first) - rank(second) || Number(Boolean(second.href)) - Number(Boolean(first.href))
    );

    for (const { path, href, toggle, target } of matches) {
      const option = document.createElement(href ? 'a' : 'button');
      option.textContent = path.at(-1);
      if (path.length > 1 || !href) {
        const context = document.createElement('small');
        const parents = path.slice(0, -1);
        context.textContent = (href ? parents : ['Show in menu', ...parents]).join(' / ');
        option.append(context);
      }

      if (href) {
        option.href = href;
        option.addEventListener('click', event => {
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          event.stopPropagation();
          input.value = '';
          render();
          window.location.assign(href);
        });
      } else {
        option.type = 'button';
        option.addEventListener('click', () => {
          const panel = toggle.parentElement.querySelector(':scope > .dropdown-menu');
          if (!panel?.classList.contains('show')) toggle.click();
          input.value = '';
          render();
          toggle.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'nearest' });
        });
      }
      results.append(option);
    }

    if (!matches.length) {
      const message = document.createElement('output');
      message.textContent = 'No matching menu items';
      results.append(message);
    }
  }

  input.addEventListener('input', render);
  search.addEventListener('keydown', event => {
    const options = Array.from(results.querySelectorAll('a, button'));
    const index = options.indexOf(document.activeElement);

    if (event.key === 'Escape') {
      event.preventDefault();
      input.value = '';
      render();
      input.focus();
    } else if (event.key === 'Enter' && event.target === input && options.length) {
      event.preventDefault();
      options[0].click();
    } else if (event.key === 'ArrowDown' && index + 1 < options.length) {
      event.preventDefault();
      options[index + 1].focus();
    } else if (event.key === 'ArrowUp' && index >= 0) {
      event.preventDefault();
      (options[index - 1] ?? input).focus();
    }
  });
})();
