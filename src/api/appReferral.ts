export function trackReferral(source: string, id: number, event: string) {
  const body = new URLSearchParams({source, appId:String(id), event})
  void fetch('/api/public/app-referral', { method:'POST', body, keepalive:true, credentials:'omit', referrerPolicy:'no-referrer' }).catch(()=>{})
}
