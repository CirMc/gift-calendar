import { demo, view, update } from "./calendar.js";
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname != "/api/calendar") return env.ASSETS.fetch(req);
    const key = req.headers.get("Authorization")?.slice(7);
    if (
      !key ||
      key.length < 32 ||
      ![env.OWNER, env.GUEST].includes(key) ||
      env.OWNER === env.GUEST
    )
      return reply({ error: "Abre tu enlace privado." }, 401);
    const admin = key === env.OWNER;
    const row = await env.DB.prepare(
      "SELECT data FROM calendar WHERE id=1",
    ).first();
    let s = row?.data ? JSON.parse(row.data) : demo();
    if (req.method === "POST") {
      try {
        const next = update(s, await req.json(), admin);
        const result = await env.DB.prepare(
          "UPDATE calendar SET data=?,rev=? WHERE id=1 AND rev=?",
        )
          .bind(JSON.stringify(next), next.rev, s.rev)
          .run();
        if (!result.meta.changes)
          return reply(
            { error: "El calendario cambió. Recarga la página." },
            409,
          );
        s = next;
      } catch {
        return reply(
          {
            error:
              "No se pudo guardar. Revisa el tamaño, los permisos o la fecha.",
          },
          400,
        );
      }
    }
    return reply({
      admin,
      state: view(s, admin),
      invite: admin ? env.GUEST : undefined,
    });
  },
};
