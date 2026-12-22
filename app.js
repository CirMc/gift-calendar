import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/nunito-sans/latin-500.css";
import "@fontsource/nunito-sans/latin-800.css";
import "./style.css";
import "./custom.css";
import { demo, view, update, remaining, unlocked } from "./calendar.js";
import { play } from "./music.ts";
import QR from "qrcode";
const root = document.querySelector("#app"),
  modal = document.querySelector("dialog"),
  status = document.querySelector("[role=status]");
const cloud = import.meta.env.VITE_SHARED === "1",
  storage = "gift-calendar-v1";
let source,
  state,
  owner = true,
  invite,
  tab = 0,
  playing = false,
  timer,
  busy = false;
const icons = Array.from("🎁🌲🌟🧣🍪🕯🎄🎀☕🎶🎡🛷🌙🍫🎅🌠🧸🔔🎉🍬💌🧤🎨🎈🎊");
const tabs = ["Calendario", "Favores", "Historial", "Logros"];
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (a, t, i = "", cls = "sub") =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  a +
  '" data-id="' +
  i +
  '">' +
  t +
  "</button>";
const cols = (n) => Math.ceil(Math.sqrt(n));
function notify(t) {
  (modal.open ? modal : document.body).append(status);
  status.textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => (status.textContent = ""), 4500);
}
function show(html) {
  modal.innerHTML =
    "<section>" + btn("close", "×", "", "close") + html + "</section>";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
if (cloud && location.hash) {
  sessionStorage.setItem(storage, location.hash.slice(1));
  history.replaceState(null, "", location.pathname);
}
async function sync(action, quiet = false) {
  if (busy) return;
  busy = true;
  try {
    if (cloud) {
      const r = await fetch("/api/calendar", {
        method: action ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + (sessionStorage.getItem(storage) || ""),
          "Content-Type": "application/json",
        },
        body: action ? JSON.stringify(action) : undefined,
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      if (quiet && data.state.rev === state.rev) return;
      owner = data.admin;
      invite = data.invite;
      state = data.state;
    } else {
      source = JSON.parse(localStorage.getItem(storage) || "null") || demo();
      if (action) {
        source = update(source, action, owner);
        localStorage.setItem(storage, JSON.stringify(source));
      }
      state = view(source, owner);
    }
    if (!quiet) modal.close();
    render();
    return true;
  } catch (e) {
    if (!state) root.textContent = e.message;
    notify(e.message);
    return false;
  } finally {
    busy = false;
  }
}
const act = (action, i, config) => sync({ action, i, config, rev: state.rev });
const full = () => state.open.length === state.items.length;
const label = (who) =>
  [
    "Regalo de " + esc(state.from),
    "Regalo de " + esc(state.to),
    "Plan compartido",
  ][who];
const date = (i) =>
  new Date(
    Date.parse(state.start + "T00:00:00Z") + 86400000 * i,
  ).toLocaleDateString("es", { timeZone: "UTC" });
function render() {
  const s = state,
    n = s.items.length;
  let content = "";
  if (!tab) {
    const doors = s.items
      .map((g, i) => {
        const opened = s.open.includes(i);
        const inside = opened
          ? s.photo[i]
            ? '<img alt="" src="' + s.photo[i] + '">'
            : "<span>✓</span>"
          : "<strong>" +
            (i + 1) +
            "</strong><span>" +
            (unlocked(s, i) ? icons[i % icons.length] : "🔒") +
            "</span><i>✦</i>";
        return btn(
          "door",
          inside,
          i,
          opened ? "revealed" : "door color" + ((i % 3) + 1),
        ).replace("<button", '<button aria-label="Casilla ' + (i + 1) + '"');
      })
      .join("");
    content =
      '<div class="calendar"><div class="progress">🔥 ' +
      s.open.length +
      " / " +
      n +
      '<div><i style="width:' +
      (100 * s.open.length) / n +
      '%"></i></div>' +
      btn("letter", full() ? "💌 Leer carta" : "🔒 Carta final", "", "") +
      '</div><div style="--cols:' +
      cols(n) +
      '" class="grid ' +
      (full() ? "all" : "") +
      '">' +
      doors +
      "</div>" +
      (full() && s.photo.length ? btn("photo", "Ver foto completa") : "") +
      "</div>";
  } else if (tab === 1) {
    content =
      s.open
        .filter((i) => remaining(s, i) > 0)
        .map((i) =>
          btn(
            "door",
            icons[i % 25] +
              " <span><small>" +
              label(s.items[i].who) +
              "</small>" +
              esc(s.items[i].title) +
              "</span>" +
              remaining(s, i) +
              " ×",
            i,
            "row",
          ),
        )
        .join("") || "Abre una casilla para descubrir un favor.";
  } else if (tab === 2) {
    content =
      "<h3>" +
      s.history.filter((h) => !h.done).length +
      " pendientes</h3>" +
      s.history
        .map(
          (h) =>
            '<div class="row"><span>' +
            esc(h.title) +
            "<small>" +
            label(h.who) +
            " · " +
            new Date(h.time).toLocaleDateString("es") +
            "</small></span>" +
            (h.done ? "✓ Hecho" : btn("done", "Completar", h.id)) +
            "</div>",
        )
        .join("");
  } else {
    const events = s.history.filter((h) => h.round >= s.badges);
    content = [
      [s.open.length, "La primera sorpresa"],
      [events.length, "Primer canje"],
      [events.some((h) => h.done), "Un deseo cumplido"],
      [full(), "Calendario completo"],
    ]
      .map(
        ([yes, t]) =>
          '<div class="row">' + (yes ? "🏆" : "🔒") + " " + t + "</div>",
      )
      .join("");
  }
  root.innerHTML =
    '<div class="snow">' +
    Array.from(
      { length: 42 },
      (_, i) =>
        '<i style="width:2px;left:' +
        ((i * 37) % 100) +
        "%;animation-duration:" +
        (10 + (i % 6)) +
        "s;animation-delay:-" +
        i +
        's"></i>',
    ).join("") +
    '</div><header><div class="bar"><button class="brand" data-action="home">✦ Gift Calendar</button><nav>' +
    tabs.map((t, i) => btn("tab", t, i, i === tab ? "active" : "")).join("") +
    '</nav><div class="controls">' +
    btn("sound", playing ? "♫" : "♩", "", "") +
    btn("settings", owner ? "Personalizar" : "Opciones", "", "") +
    '</div></div></header><main><div class="hero"><div class="eyebrow">✦ De ' +
    esc(s.from) +
    " para " +
    esc(s.to) +
    " ✦</div><h1>" +
    esc(tab ? tabs[tab] : s.title) +
    "</h1><p>" +
    (cloud
      ? "Calendario compartido"
      : "Demo local · Solo se guarda en este navegador") +
    "</p></div>" +
    (tab ? '<section class="panel">' + content + "</section>" : content) +
    '<div class="foot">' +
    (cloud ? "" : btn("switch", "Probar como " + esc(owner ? s.to : s.from))) +
    "</div></main>";
}
function gift(i) {
  const g = state.items[i],
    left = remaining(state, i);
  const can = g.who === 2 || g.who === (owner ? 1 : 0);
  show(
    "<h2>" +
      esc(g.title) +
      "</h2><p>" +
      label(g.who) +
      " · " +
      left +
      " de " +
      g.uses +
      " usos</p>" +
      (left && can
        ? btn("ask", "Canjear favor", i, "primary")
        : left
          ? "<p>Puede canjearlo " + esc(owner ? state.to : state.from) + "</p>"
          : "Agotado") +
      btn("close", "Volver"),
  );
}
function row(g, i) {
  return (
    '<div class="gift"><b>' +
    (i + 1) +
    '</b><input required maxlength="140" aria-label="Favor ' +
    (i + 1) +
    '" value="' +
    esc(g.title) +
    '"><input aria-label="Usos" type="number" min="1" max="99" required value="' +
    g.uses +
    '"><select aria-label="Quién lo ofrece">' +
    ["Quien regala", "Quien recibe", "Ambos"]
      .map(
        (v, k) =>
          "<option " +
          (g.who === k ? "selected" : "") +
          ' value="' +
          k +
          '">' +
          v +
          "</option>",
      )
      .join("") +
    "</select></div>"
  );
}
function rows() {
  return [...modal.querySelectorAll(".gift")].map((e) => ({
    title: e.children[1].value,
    uses: +e.children[2].value,
    who: +e.children[3].value,
  }));
}
function settings() {
  const s = state;
  if (!owner)
    return show(
      "<h2>Opciones</h2>" +
        btn("sound", "Activar o pausar música") +
        (!cloud ? btn("switch", "Volver al editor") : ""),
    );
  const fields = [
    ["title", "Título"],
    ["from", "Quien regala"],
    ["to", "Quien recibe"],
  ];
  show(
    "<h2>Tu calendario</h2><form>" +
      fields
        .map(
          ([id, l]) =>
            "<label>" +
            l +
            '<input required maxlength="70" name="' +
            id +
            '" value="' +
            esc(s[id]) +
            '"></label>',
        )
        .join("") +
      '<label>Primera fecha · deja vacío para apertura libre<input type="date" name="start" value="' +
      s.start +
      '"></label><small>Con fecha se abre una casilla al día a las 00:00 UTC.</small><label>Foto de fondo<input type="file" name="picture" accept="image/jpeg,image/png,image/webp"></label>' +
      (s.photo.length
        ? '<label><input type="checkbox" name="remove"> Quitar foto</label>'
        : "") +
      '<label>Carta final<textarea name="letter" maxlength="12000">' +
      esc(s.letter) +
      '</textarea></label><label>Casillas (1–31)<input type="number" min="1" max="31" required name="size" value="' +
      s.items.length +
      '"></label><p>Favor · Usos · Quién lo ofrece</p><div id="rows">' +
      s.items.map(row).join("") +
      '</div><p>Cambiar los favores reinicia las casillas y los logros. El historial se conserva.</p><button class="primary">Guardar cambios</button></form>' +
      btn("refill", "Recargar usos") +
      btn("restart", "Reiniciar calendario y logros") +
      (cloud
        ? btn("qr", "QR para quien recibe")
        : btn("clear", "Borrar datos y restaurar demo")),
  );
  const f = modal.querySelector("form");
  f.elements.size.onchange = () => {
    const n = +f.elements.size.value;
    if (!Number.isInteger(n) || n < 1 || n > 31) return;
    const prev = rows();
    modal.querySelector("#rows").innerHTML = Array.from({ length: n }, (_, i) =>
      row(prev[i] || { title: "", uses: 1, who: 0 }, i),
    ).join("");
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const data = new FormData(f),
      items = rows(),
      file = data.get("picture");
    if (items.length !== +data.get("size")) return;
    if (
      s.open.length &&
      JSON.stringify(items) !== JSON.stringify(s.items) &&
      !confirm("¿Guardar los favores y cerrar las casillas?")
    )
      return;
    try {
      let photo = data.has("remove") ? [] : s.photo;
      if (file.size) photo = await tiles(file, items.length);
      else if (photo.length && items.length !== s.items.length)
        photo = await tiles(
          await (await fetch(photo.at(-1))).blob(),
          items.length,
        );
      const config = {
        ...Object.fromEntries(
          ["title", "from", "to", "letter", "start"].map((k) => [
            k,
            data.get(k),
          ]),
        ),
        items,
        photo,
      };
      if (await act("save", 0, config)) {
        tab = 0;
        render();
        notify("Calendario guardado");
      }
    } catch (err) {
      notify(err.message);
    }
  };
}
async function tiles(file, n) {
  const img = await createImageBitmap(file);
  const w = cols(n),
    h = Math.ceil(n / w),
    size = Math.min(img.width / w, img.height / h);
  const c = document.createElement("canvas");
  c.width = c.height = Math.floor(1100 / Math.max(w, h));
  const result = Array.from({ length: n }, (_, i) => {
    c.getContext("2d").drawImage(
      img,
      (img.width - size * w) / 2 + (i % w) * size,
      (img.height - size * h) / 2 + Math.floor(i / w) * size,
      size,
      size,
      0,
      0,
      c.width,
      c.height,
    );
    return c.toDataURL("image/jpeg", 0.76);
  });
  const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
  c.width = Math.max(1, Math.round(img.width * scale));
  c.height = Math.max(1, Math.round(img.height * scale));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  result.push(c.toDataURL("image/jpeg", 0.72));
  img.close();
  return result;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b || busy) return;
  const a = b.dataset.action,
    i = +b.dataset.id;
  if (a === "close") modal.close();
  if (a === "home" || a === "tab") {
    tab = i;
    render();
  }
  if (a === "switch") {
    owner = !owner;
    tab = 0;
    await sync();
  }
  if (a === "sound") {
    playing = !playing;
    play(playing, 0.4);
    render();
  }
  if (a === "settings") settings();
  if (a === "door") {
    if (!unlocked(state, i) && !state.open.includes(i))
      return notify("Disponible el " + date(i));
    if (state.open.includes(i) || (await act("open", i))) gift(i);
  }
  if (a === "letter")
    show(
      '<h2>Carta final</h2><div class="paper">' +
        (full()
          ? esc(state.letter) || "Todavía no hay carta."
          : "Abre todas las casillas para leerla.") +
        "</div>",
    );
  if (a === "photo" && full())
    show(
      '<img width="100%" alt="Foto completa" src="' + state.photo.at(-1) + '">',
    );
  if (a === "ask")
    show(
      "<h2>¿Canjear el favor?</h2>" +
        btn("use", "Confirmar", i, "primary") +
        btn("close", "Cancelar"),
    );
  if (["done", "use"].includes(a) && (await act(a, i)))
    notify(a === "done" ? "¡Completado!" : "Canje registrado en el historial");
  if (
    ["restart", "refill", "clear"].includes(a) &&
    confirm(
      b.textContent + " — ¿Continuar? Se perderán los cambios sin guardar.",
    )
  ) {
    tab = 0;
    await act(a);
  }
  if (a === "qr" && invite) {
    const url = location.origin + "/#" + invite;
    const src = await QR.toDataURL(url, { width: 640 });
    show(
      '<h2>Acceso privado</h2><p>Comparte solo con quien recibe el regalo.</p><a download="gift.png" href="' +
        src +
        '"><img width="100%" src="' +
        src +
        '" alt="QR">Descargar QR</a>',
    );
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === storage) sync(null, true);
});
sync();
if (cloud)
  setInterval(() => {
    if (!document.hidden && !modal.open && state) sync(null, true);
  }, 20000);
