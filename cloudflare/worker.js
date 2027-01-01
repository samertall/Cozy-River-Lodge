export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname !== "cozy-river-lodge.samertall.com") return new Response(null, {status: 404});
    if (!["GET","HEAD"].includes(request.method)) return new Response(null, {status: 405, headers: {Allow:"GET, HEAD"}});
    url.protocol = "https:";
    url.host = "cozy-river-lodge-gsbr.onrender.com";
    url.port = "";
    const headers = new Headers();
    for (const name of ["Accept","Range","If-None-Match","If-Modified-Since","If-Range"]) {
      if (request.headers.has(name)) headers.set(name,request.headers.get(name));
    }
    return fetch(url.toString(), {method:request.method, headers, redirect:"manual"});
  }
};
