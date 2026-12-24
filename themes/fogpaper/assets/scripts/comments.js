(() => {
  const section = document.getElementById('fogpaper-comments');
  if (!section) return;
  const button = section.querySelector('.comment-load');
  const status = section.querySelector('.comment-status');
  const mount = section.querySelector('.comment-mount');
  if (!button || !status || !mount) return;
  let css = [], sdk;
  let busy = false;
  let loaded = false;
  const theme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const setError = () => {
    busy = false;
    button.disabled = false;
    button.hidden = false;
    status.textContent = '暂时无法加载评论，请稍后重试。';
    mount.replaceChildren();
    css.forEach(link=>link.remove());
    css=[];
    sdk?.remove();
    sdk=undefined;
  };
  new MutationObserver(() => {
    if (section.dataset.platform !== 'giscus') return;
    mount.querySelector('iframe.giscus-frame')?.contentWindow?.postMessage({giscus: {setConfig: {theme: theme()}}}, 'https://giscus.app');
  }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  button.hidden = false;
  button.addEventListener('click', async () => {
    if (busy || loaded) return;
    busy = true;
    button.disabled = true;
    status.textContent = '加载中……';
    try {
      if (section.dataset.platform === 'waline') {
        const url = new URL(section.dataset.server);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error('invalid HTTPS Waline URL');
        const directory = '/media/fogpaper-waline/';
        const addStylesheet = (name) => new Promise((resolve,reject)=>{
          const link=document.createElement('link');
          link.rel='stylesheet';link.href=directory+name;
          link.addEventListener('load',resolve,{once:true});link.addEventListener('error',reject,{once:true});
          css.push(link);document.head.append(link);
        });
        await Promise.all(['waline.css','fogpaper.css'].map(addStylesheet));
        if (!window.Waline || typeof window.Waline.init !== 'function') {
          await new Promise((resolve,reject)=>{
            sdk=document.createElement('script');
            sdk.src=directory+'waline.umd.js';sdk.async=true;
            sdk.addEventListener('load',resolve,{once:true});sdk.addEventListener('error',reject,{once:true});
            mount.append(sdk);
          });
        }
        if (!window.Waline || typeof window.Waline.init!=='function') throw new Error('Waline 3.18.0 client unavailable');
        window.Waline.init({el: mount, serverURL: url.href, dark: 'html[data-theme="dark"]', path: location.pathname, emoji:false,search:false,imageUploader:false,texRenderer:false,highlighter:false});
      } else if (section.dataset.platform === 'giscus') {
        const script = document.createElement('script');
        script.src = 'https://giscus.app/client.js';
        script.async = true;
        script.crossOrigin = 'anonymous';
        for (const [key, value] of Object.entries({
          repo: section.dataset.repo, 'repo-id': section.dataset.repoId, category: section.dataset.category,
          'category-id': section.dataset.categoryId, mapping: 'pathname', theme: theme(), lang: document.documentElement.lang.toLowerCase() === 'zh-cn' ? 'zh-CN' : 'en',
          'reactions-enabled': '1', 'emit-metadata': '0', 'input-position': 'top'
        })) script.setAttribute('data-' + key, value);
        await new Promise((resolve, reject) => {
          script.addEventListener('load', resolve, {once: true});
          script.addEventListener('error', reject, {once: true});
          mount.append(script);
        });
      } else { throw new Error('unsupported comments'); }
      loaded = true;
      busy = false;
      button.hidden = true;
      status.textContent = '';
    } catch (_) { setError(); }
  });
})();
