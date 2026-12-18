import pkg from "./dist/index.js";



export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const q = url.searchParams.get("q");
    const id = url.searchParams.get("id");

    if (url.pathname === "/health") {
      return Response.json({ ok: true });
    }

    if (!env.MUSIC_TOKEN || env.MUSIC_TOKEN.length < 24) {
      return new Response("Chưa cấu hình MUSIC_TOKEN", {
        status: 503
      });
    }

    const auth = "Basic " + btoa("solar:" + env.MUSIC_TOKEN);

    if (request.headers.get("Authorization") !== auth) {
      return new Response("Yêu cầu đăng nhập", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Solar Music"'
        }
      });
    }

    try {
    const ZingMp3 = Object.assign(
        Object.create(Object.getPrototypeOf(pkg.ZingMp3)),
        pkg.ZingMp3,
        {
            CTIME: String(Math.floor(Date.now() / 1000))
        }
    );

    switch (url.pathname) {
        case "/api/search":
          if (!q) return Response.json({ error: "Thiếu q" }, { status: 400 });
          return Response.json(await ZingMp3.search(q));

        case "/api/song":
          if (!id) return Response.json({ error: "Thiếu id" }, { status: 400 });
          return Response.json(await ZingMp3.getSong(id));

        case "/api/song/stream": {
          if (!id) return Response.json({ error: "Thiếu id" }, { status: 400 });

          const result = await ZingMp3.getSong(id);
          const audio = result?.data?.["128"];

          if (typeof audio !== "string" || !audio.startsWith("https://")) {
            return Response.json({
              error: "Không có luồng nhạc HTTPS khả dụng"
            }, { status: 404 });
          }

          return Response.redirect(audio, 302);
        }

        case "/api/info-song":
          return Response.json(await ZingMp3.getInfoSong(id));

        case "/api/lyric":
          return Response.json(await ZingMp3.getLyric(id));

        default:
          return env.ASSETS.fetch(request);
      }
    } catch (error) {
      return Response.json({
        error: "Lỗi nguồn nhạc",
        message: String(error?.message || error)
      }, { status: 502 });
    }
  }
};
