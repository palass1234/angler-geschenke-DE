(() => {
  // Nur verlinken, wenn der Artikel selbst das Geschenk ist. Gemeinsame Zeit und Erinnerungen bleiben werbefrei.
  const products = [
    ["B0F3WRNP1D", "Chanumetal Köderbox mit 7 Fächern", ["Seine erste Köderbox"]],
    ["B0063879QQ", "Ortlieb Back-Roller City", ["Alles fürs Rad"]],
    ["B01MQRHYJV", "Therm-a-Rest Z Seat", ["Ein Platz am Ufer", "Ein warmer Platz", "Eine kleine Sitzunterlage"]],
    ["B0BVWJ1KG1", "Sea to Summit Packsack · 13 l", ["Ein kleiner Packsack", "Sein Reisebegleiter", "Ein warmes Paar in Reserve"]],
    ["B002TSMGJ4", "LEUCHTTURM1917 Notizbuch · A6", ["Ein kleines Tourenbuch"]],
    ["B01878D82I", "Petromax Emaillebecher · 300 ml", ["Ein zweiter Emaillebecher"]],
    ["B09G3B8767", "Danish Endurance Expert Pro · Größe prüfen", ["Wärme von unten", "Wärme bis in die Zehen"]],
    ["B0HS434RQG", "Ocoopa Handwärmer · 2er-Set", ["Freie Finger fürs Feine", "Wiederverwendbare Taschenwärmer", "Wärme bis in die Zehen"]],
    ["B018M18FJQ", "Thermos Stainless King · 1,2 l", ["Eine Thermoskanne mit Becher"]],
    ["B07D8W7BWL", "Danish Endurance Wandersocken · Größe prüfen", ["Ein Paar Wandersocken", "Ein warmes Paar in Reserve"]],
    ["B0CGN4ZQJH", "ACUSHLA Merinowolldecke", ["Ein warmer Platz"]]
  ];
  const redPerch = new Map([
    ['Seine erste Köderbox', ['Passende Köder · Barschedition', 'barschedition']],
    ['Hechte unter der Mitternachtssonne', ['Für die Reise · Hechtedition', 'hechtedition']]
  ]);
  window.addGiftLinks = (node, idea) => {
    const matches = products.filter(([, , ideas]) => ideas.includes(idea));
    const edition = redPerch.get(idea);
    if (!matches.length && !edition) return;
    const block = document.createElement('div');
    block.className = 'gift-links';
    if (edition) {
      const link = document.createElement('a');
      link.href = 'https://red-perch.de/product/' + edition[1] + '-das-perfekte-geschenk-fuer-angler/';
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = edition[0];
      const action = document.createElement('em');
      action.textContent = 'Bei Red Perch ansehen ↗';
      link.append(action);
      block.append(link);
    }
    for (const [asin, name] of matches) {
      const link = document.createElement('a');
      link.href = 'https://www.amazon.de/dp/' + asin + '?tag=anglergeschen-21';
      link.rel = 'sponsored nofollow noopener';
      link.target = '_blank';
      link.textContent = name;
      const action = document.createElement('em');
      action.textContent = 'Bei Amazon ansehen ↗';
      link.append(action);
      block.append(link);
    }
    const note = document.createElement('div');
    note.textContent = 'Werbung · Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.';
    if (matches.length) block.append(note);
    node.append(block);
  };
})();
