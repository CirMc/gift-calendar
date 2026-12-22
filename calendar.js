export function demo() {
  const ideas = [
    "Desayuno en la cama",
    "Tarde de juegos",
    "Chocolate caliente",
    "Un paseo por el parque",
    "Cena casera",
    "Sesión de cine",
    "Un picnic",
    "Ruta en bici",
    "Noche de estrellas",
    "Postre favorito",
    "Una lista de canciones",
    "Visita a un museo",
    "Hornear galletas",
    "Un café sin prisas",
    "Hacer una foto juntos",
    "Tarde de lectura",
    "Una postal a mano",
    "Paseo por las luces",
    "Un baile en casa",
    "Día sin tareas",
    "Preparar una pizza",
    "Excursión sorpresa",
    "Maratón de series",
    "Una canción dedicada",
    "Un deseo a elegir",
  ];
  return {
    rev: 0,
    title: "Calendario de Adviento",
    from: "Alex",
    to: "Sam",
    start: "",
    letter:
      "Gracias por compartir tantos momentos. ¿Cuál será nuestra próxima aventura?",
    items: ideas.map((title, i) => ({
      title,
      uses: i === 2 ? 3 : 1,
      who: i % 3 === 1 ? 2 : 0,
    })),
    photo: [],
    open: [],
    history: [],
    round: 1,
    badges: 1,
  };
}
export function unlocked(s, i, now = Date.now()) {
  return !s.start || Date.parse(s.start + "T00:00:00Z") + 86400000 * i <= now;
}
export function remaining(s, i) {
  return (
    s.items[i].uses -
    s.history.filter((h) => h.i === i && h.round === s.round).length
  );
}
export function view(s, admin) {
  if (admin) return s;
  return {
    ...s,
    letter: s.open.length === s.items.length ? s.letter : "",
    items: s.items.map((g, i) => (s.open.includes(i) ? g : null)),
    photo: s.photo.map((part, i) =>
      s.open.includes(i) || s.open.length === s.items.length ? part : null,
    ),
  };
}
function check(ok) {
  if (!ok)
    throw Error(
      "Acción no disponible. Revisa los datos o actualiza la página.",
    );
}
function valid(v, n) {
  return typeof v === "string" && v.trim() && v.length <= n;
}
export function update(current, a, admin, now = Date.now()) {
  let s = structuredClone(current);
  const { action, i } = a;
  check(s.rev === a.rev);
  const gift = s.items[i];
  switch (action) {
    case "save": {
      check(admin);
      const { title, from, to, start, letter, items, photo } = a.config;
      check(
        [title, from, to].every((v) => valid(v, 70)) &&
          typeof letter === "string" &&
          letter.length <= 12000,
      );
      check(
        start === "" ||
          (/^\d{4}-\d{2}-\d{2}$/.test(start) &&
            Number.isFinite(Date.parse(start))),
      );
      check(
        Array.isArray(items) &&
          items.length >= 1 &&
          items.length <= 31 &&
          items.every(
            (g) =>
              valid(g.title, 140) &&
              [0, 1, 2].includes(g.who) &&
              Number.isInteger(g.uses) &&
              g.uses >= 1 &&
              g.uses <= 99,
          ),
      );
      check(
        Array.isArray(photo) &&
          (!photo.length || photo.length === items.length + 1) &&
          photo.every((p) =>
            /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p),
          ),
      );
      if (JSON.stringify(s.items) !== JSON.stringify(items)) {
        s.open = [];
        s.round++;
        s.badges = s.round;
      }
      Object.assign(s, { title, from, to, start, letter, items, photo });
      break;
    }
    case "open":
      check(
        Number.isInteger(i) &&
          gift &&
          unlocked(s, i, now) &&
          !s.open.includes(i),
      );
      s.open.push(i);
      break;
    case "use":
      check(
        s.open.includes(i) &&
          remaining(s, i) > 0 &&
          (gift.who === 2 || gift.who === (admin ? 1 : 0)),
      );
      s.history.unshift({
        id: s.rev + 1,
        i,
        title: gift.title,
        round: s.round,
        time: now,
        who: gift.who,
      });
      break;
    case "done": {
      const h = s.history.find((h) => h.id === i);
      check(h && !h.done);
      h.done = now;
      break;
    }
    case "refill":
      check(admin);
      s.round++;
      break;
    case "restart":
      check(admin);
      s.round++;
      s.badges = s.round;
      s.open = [];
      break;
    case "clear":
      check(admin);
      s = demo();
      s.rev = current.rev;
      break;
    default:
      check(false);
  }
  s.rev++;
  check(new TextEncoder().encode(JSON.stringify(s)).length < 1600000);
  return s;
}
