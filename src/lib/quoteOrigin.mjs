// In memory for this single-page visit only. Never persist URLs, campaign values or IDs.
export function classify(referrer,search){
  try{
    const params=new URLSearchParams(search);
    if([...params.keys()].some(k=>/^(gclid|gbraid|wbraid|msclkid|dclid|gad_source|utm_.+)$/i.test(k)))return 'other';
    if(!referrer)return 'other';
    const u=new URL(referrer);
    return u.protocol==='https:'&&/^(www\.)?google\.com(\.au)?$/.test(u.hostname)?'google':'other';
  }catch{return undefined}
}
