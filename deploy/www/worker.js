// Mengalihkan www.baguspdf.com ke baguspdf.com
export default { fetch(request) { const u = new URL(request.url); u.protocol = 'https:'; u.hostname = 'baguspdf.com'; return Response.redirect(u.href, 301); } };
