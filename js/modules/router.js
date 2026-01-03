export class Router{
  constructor(onRoute){
    this.onRoute = onRoute;
    this.routes = new Map();
  }

  parse(){
    const hash = location.hash || '#/dashboard';
    const [path, queryStr] = hash.replace('#','').split('?');
    const parts = path.split('/').filter(Boolean);
    const name = parts[0] || 'dashboard';
    const params = parts.slice(1);

    const query = {};
    if (queryStr){
      for (const kv of queryStr.split('&')){
        const [k,v] = kv.split('=');
        query[decodeURIComponent(k)] = decodeURIComponent(v || '');
      }
    }
    return { name, params, query, raw: hash };
  }

  async handle(){
    const r = this.parse();
    await this.onRoute(r);
  }

  start(){
    window.addEventListener('hashchange', () => this.handle());
    this.handle();
  }
}
