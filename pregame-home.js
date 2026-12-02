(() => {
  const board = document.getElementById('pregame-division-board');
  const source = document.getElementById('pregame-division-source');
  const standingsStatus = document.getElementById('standings-hq-status');
  const add = (parent, tag, text) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  };

  function renderDivisions() {
    const rows = window.APHomeDivisions;
    if (!rows) return;
    const fragment = document.createDocumentFragment();
    for (const division of ['Heroes', 'Villains']) {
      const column = add(fragment, 'section');
      column.className = 'pregame-division';
      const heading = add(column, 'h3');
      const link = add(heading, 'a', division);
      link.href = '#standings';
      const list = add(column, 'ol');
      const teams = rows.filter(team => team.division === division);
      if (!teams.length) add(column, 'p', 'Division unavailable');
      for (const team of teams) {
        const row = add(list, 'li');
        add(row, 'strong', team.name);
        add(row, 'span', team.record);
        const status = team.flags.includes('Z') ? 'Clinched bye'
          : team.flags.includes('Y') ? 'Won division'
          : team.status.replace(' / unconfirmed', '');
        add(row, 'small', status).dataset.status = team.status;
      }
    }
    board.replaceChildren(fragment);
  }

  function renderSource() {
    const status = standingsStatus.textContent;
    if (status.startsWith('SAVED SNAPSHOT')) {
      source.textContent = status.split(' · ').slice(0, 2).join(' · ');
    } else if (status.startsWith('LIVE UPDATE UNAVAILABLE')) {
      source.textContent = window.APHomeDivisions ? 'Showing last available standings.' : '';
      if (!window.APHomeDivisions) board.firstElementChild.textContent = 'Division standings are temporarily unavailable.';
    } else {
      source.textContent = '';
    }
  }

  window.addEventListener('ap-division-update', renderDivisions);
  new MutationObserver(renderSource).observe(standingsStatus, {childList: true, subtree: true});
  renderDivisions();
  renderSource();
})();
