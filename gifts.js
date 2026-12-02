// Each budget describes a complete gift, including the personal part.
const budgets = {
  klein: 'Unter 50 €',
  mittel: '50–100 €',
  gross: 'Über 100 €'
};
const recipients = {
  partner: ['Meinen Partner', 'Für dich, mein Lieblingsmensch'],
  sohn: ['Meinen Sohn', 'Für meinen Sohn'],
  freund: ['Einen Freund', 'Schön, dass es dich gibt'],
  jemand: ['Jemand anderen', 'Für dich']
};
const gifts = [
  {
    slug: 'kaffee-am-ufer', image: 'kaffee', theme: 'Sein Morgenritual',
    scene: 'Er ist vor der Sonne wach.', short: 'Der erste Kaffee am See',
    intro: 'Wenn die Küche noch dunkel ist, hörst du schon den Deckel seiner Thermoskanne klicken.',
    alt: 'Illustrierte Thermosflasche und Emaillebecher auf einem Holzsteg am See',
    note: 'Wenn du den ersten Schluck trinkst und der See noch ganz still ist, denk kurz an mich. Ich bin in Gedanken dabei.',
    choices: {
      klein: ['Der Becher für den ersten Schluck', 'Ein Emaillebecher, seine Lieblingsbohnen und ein Frühstück für unterwegs.', 'Schau nach, aus welcher Tasse er zu Hause trinkt. Such einen ähnlich großen Becher aus und pack die erste Portion Kaffee gleich dazu.', 'Den Frühstücksbeutel legst du am Vorabend neben seine Angeltasche. Auf dem Becher wartet deine Karte.', 'Emaillebecher bei Petromax ansehen', 'https://petromax.de/products/emaille-becher'],
      mittel: ['Ein Stück Zuhause zum Mitnehmen', 'Eine Isolierflasche mit seinem Lieblingskaffee für die erste Pause am Ufer.', 'Prüfe, wie viel Platz seine Tasche hat und ob er aus einem Becherdeckel trinkt. Eine Literflasche ist eine Idee für lange Tage. Hat er bereits eine gute Flasche, ergänze lieber sein Frühstücksritual.', 'Fülle die Flasche am Morgen seiner nächsten Tour. Häng die Karte mit einer Schnur an den Griff.', 'Literflasche bei Stanley ansehen', 'https://eu.stanley1913.com/de/products/classic-legendary-bottle-1-1-qt'],
      gross: ['Vier Morgen nur für ihn', 'Ein ganzes Frühstücksritual mit Flasche, zwei Bechern und vier verabredeten Morgenden.', 'Stelle eine Isolierflasche, zwei Becher und vier Portionen seiner Lieblingsröstung zusammen. Plane pro Monat einen frühen Start, an dem du das Frühstück übernimmst.', 'Schreibe die vier Termine auf einzelne Zettel. Einen darf er für ein gemeinsames Frühstück am See einlösen.', 'Isolierflasche bei Stanley ansehen', 'https://eu.stanley1913.com/de/products/classic-legendary-bottle-1-1-qt']
    }
  },
  {
    slug: 'zeit-am-wasser', image: 'boot', theme: 'Gemeinsame Zeit',
    scene: 'Er nimmt dich gern mit.', short: 'Ein Tag am Wasser',
    intro: 'Er rückt ein Stück auf der Bank zur Seite, sobald du kommst. Genau dieser Platz gehört zum Geschenk.',
    alt: 'Holzruderboot an einem Steg vor einem bewaldeten Ufer',
    note: 'Du suchst den Platz aus. Ich bringe das Frühstück mit und lasse den Tag frei. Diesmal komme ich mit.',
    choices: {
      klein: ['Frühstück an seinem Angelplatz', 'Ein freier Vormittag, zwei belegte Brote und du auf der Bank neben ihm.', 'Frag, an welchem Ufer er dir gern einmal die Aussicht zeigen würde. Pack warme Getränke, eine Sitzunterlage und etwas ein, das ihr beide mögt.', 'Lege zwei mögliche Termine in den Umschlag. So wird aus dem Versprechen ein gemeinsamer Morgen.'],
      mittel: ['Ein Ausflug an seinen See', 'Ein gemeinsamer Tag mit Picknick und einem Essen auf dem Heimweg.', 'Such ein Gasthaus in der Nähe seines Lieblingsgewässers aus. Plane Anfahrt und Essen für euch beide und lass ihm die Wahl, wie lange ihr am Ufer bleibt.', 'Zeichne den Weg vom See zum Gasthaus auf die Rückseite der Karte. Den Treffpunkt trägst du gleich ein.'],
      gross: ['Mit einem Guide aufs Wasser', 'Ein Wertgutschein für eine geführte Angeltour, deren Termin er aussucht.', 'Schau zuerst nach Touren in erreichbarer Nähe. Prüfe Dauer, Teilnehmerzahl, Voraussetzungen, Leihgerät und Gesamtpreis. Ein Wertgutschein kann auch einen Teil der Tour abdecken.', 'Markiere auf einer kleinen Karte das Gewässer, das zu ihm passt. Leg den Gutschein und einen Vorschlag für den Ausflug dazu.', 'Angeltour-Gutscheine bei Catch A Guide', 'https://catchaguide.de/guidings/voucher']
    }
  },
  {
    slug: 'karte-vom-lieblingssee', image: 'karte', theme: 'Sein Lieblingsplatz',
    scene: 'Er erzählt immer von diesem einen See.', short: 'Sein See für zu Hause',
    intro: 'Du kennst den Namen dieses Sees, weil er ihn so oft erwähnt. Daraus lässt sich etwas sehr Persönliches machen.',
    alt: 'Illustrierte Karte eines Sees mit Bleistift und Kompass',
    note: 'Wenn du von diesem Ort erzählst, sehe ich dir an, wie viel er dir bedeutet. Jetzt hat er auch hier einen Platz.',
    choices: {
      klein: ['Sein Lieblingsufer im Rahmen', 'Ein eigenes Uferfoto, der Name des Sees und ein kleiner Rahmen.', 'Wähle ein Foto von seinem Angelplatz. Lass es im Postkartenformat drucken und schreib Ort und Datum auf den Rand. Auch ein handgezeichneter Umriss des Sees funktioniert.', 'Schreib auf die Rückseite, wann er dir zum ersten Mal von diesem Ort erzählt hat.'],
      mittel: ['Eine Karte seines Lieblingssees', 'Ein gerahmter Kartendruck von dem Ort, an den es ihn immer wieder zieht.', 'Finde den genauen Namen des Gewässers heraus. Prüfe beim Motiv die Uferform und miss die freie Wandfläche aus. Plane Druck und Rahmen zusammen ein.', 'Markiere seinen Lieblingsplatz auf einem kleinen Stück Transparentpapier. So kann er selbst entscheiden, ob er die Markierung im Rahmen lässt.', 'Seekarten-Motive ansehen', 'https://dieweltkarte.de/collections/see-karten-poster'],
      gross: ['Sein Gewässer als Bilderreihe', 'Eine Seekarte zwischen zwei eigenen Uferfotos, in drei aufeinander abgestimmten Rahmen.', 'Such ein Sommer- und ein Winterfoto vom selben Ufer. Wähle eine passende Karte und drei Rahmen mit gleicher Außenhöhe. Lass Platz zum Aufhängen zwischen den Bildern.', 'Vermerke hinter jedem Bild einen Satz zu diesem Ort. Verpacke die Rahmen in der Reihenfolge, in der er sie öffnen soll.', 'Seekarten-Motive ansehen', 'https://dieweltkarte.de/collections/see-karten-poster']
    }
  },
  {
    slug: 'trocken-unterwegs', image: 'gepaeck', theme: 'Seine Ausrüstung',
    scene: 'Er geht bei jedem Wetter.', short: 'Trocken durch den Tag',
    intro: 'Wenn es zu nieseln beginnt, greift er einfach zur Jacke. Eine trockene zweite Schicht macht seinen Tag am Ufer angenehmer.',
    alt: 'Orangefarbener Packsack und grüner Wanderrucksack am grasigen Seeufer',
    note: 'Für Tage, an denen die Wolken schneller sind als du. Ein kleines Stück Gemütlichkeit wartet schon in deiner Tasche.',
    choices: {
      klein: ['Ein trockener Platz für Kleinkram', 'Ein kleiner Rollverschluss-Packsack für Mütze und ein Paar Ersatzsocken.', 'Schau, wie viel Platz sein Gepäck lässt. Wähle eine gut sichtbare Farbe, damit er den Beutel in der Tasche wiederfindet.', 'Pack trockene Socken in seiner Größe hinein. Die Karte kommt gleich obenauf.', 'Packsäcke bei Ortlieb ansehen', 'https://de.ortlieb.com/products/dry-bag'],
      mittel: ['Das trockene Wechselset', 'Ein Packsack, warme Socken und ein kleines Handtuch für seine nächste Tour.', 'Nimm eine seiner Wechselgarnituren als Größenprobe. Der Beutel sollte mit Kleidung noch genug Platz haben, um den Verschluss nach Anleitung zu rollen.', 'Rolle die Socken ins Handtuch und pack beides ein. Mit einem farbigen Band findet er das Set gleich wieder.', 'Packsäcke bei Ortlieb ansehen', 'https://de.ortlieb.com/products/dry-bag'],
      gross: ['Gepackt fürs lange Wochenende', 'Ein Trockenbeutel-Set mit passender Wechselwäsche für mehrere Tage am Wasser.', 'Plane mit seiner vorhandenen Tasche. Zwei verschiedenfarbige Packsäcke trennen frische und getragene Sachen. Ergänze ein Oberteil in seiner Größe und seine bevorzugten Socken.', 'Beschrifte zwei kleine Anhänger mit „Für morgen“ und „Für den Heimweg“. Stecke die Karte zum frischen Oberteil.', 'Packsäcke bei Ortlieb ansehen', 'https://de.ortlieb.com/products/dry-bag']
    }
  }
];
module.exports = { gifts, budgets, recipients };
