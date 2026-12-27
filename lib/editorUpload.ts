export async function uploadEditorialImage(file:File){
  if(file.size>32*1024*1024)throw Error('Soubor přesahuje 32 MB.');
  if(!file.type.startsWith('image/') || file.type.includes('svg'))throw Error('Použijte rastrový obrázek.');
  const url=URL.createObjectURL(file);
  let dataUrl='';
  try {
    const img=new Image();
    img.src=url;
    try{await img.decode();}catch{throw Error('Tento obrázek nelze otevřít. Zkuste JPEG, PNG nebo WebP.');}
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('Prohlížeč nepodporuje převod obrázku.');
    for(const max of [2200,1800,1400,1000]){
      const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      dataUrl=canvas.toDataURL('image/webp',0.86);
      if(dataUrl.startsWith('data:image/') && dataUrl.length<3800000)break;
    }
  }finally{URL.revokeObjectURL(url);}
  if(!dataUrl.startsWith('data:image/') || dataUrl.length>=3800000)throw Error('Obrázek je i po zmenšení příliš velký.');
  const res=await fetch('/api/admin/news/upload-image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dataUrl}),signal:AbortSignal.timeout(45000)});
  const data=await res.json().catch(()=>({}));
  if(!res.ok || !data.url)throw Error(data.error|| (res.status===413?'Soubor je příliš velký.':'Nahrání selhalo ('+res.status+').'));
  return String(data.url);
}
