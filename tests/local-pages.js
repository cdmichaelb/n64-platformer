// Route the Pages build under a subdirectory so absolute URLs fail in CI.
export const localURL='https://example.invalid/n64-platformer/';
export function serveLocal(page){
  return page.route('**/*',route=>{
    const location=new URL(route.request().url());
    const file=location.pathname.slice('/n64-platformer/'.length)||'index.html';
    if(!location.href.startsWith(localURL) || !/^[A-Za-z0-9-]+\.(html|js|mp3|pcm)$/.test(file))
      return route.abort('failed');
    return route.fulfill({path:'output/pages/'+file});
  });
}
