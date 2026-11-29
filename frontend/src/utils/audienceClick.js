let pendingClick;

export function rememberAudienceClick(request) {
  pendingClick = request.catch(() => {});
}

export async function waitForAudienceClick() {
  if (!pendingClick) return;
  const click = pendingClick;
  let timer;
  try {
    await Promise.race([click, new Promise(resolve => { timer = setTimeout(resolve, 400); })]);
  } finally {
    clearTimeout(timer);
    if (pendingClick === click) pendingClick = undefined;
  }
}
