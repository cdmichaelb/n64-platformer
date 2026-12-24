const wrap=(i,n)=>(i+n)%n;
export function focusItem(item){
  item.focus({preventScroll:true});
  item.scrollIntoView({block:'nearest',inline:'nearest'});
}

// Re-evaluate on each step. Unlocks, progress and the current screen can
// change which controls are visible while the menu is open.
export function navigate(groups,initial,{x,y,confirm,shoulder},preserveColumn=false){
  const rows=groups.map(group=>Array.from(group).filter(item=>!item.disabled && item.getClientRects().length))
    .filter(row=>row.length);
  const active=document.activeElement;
  const current=rows.find(row=>row.includes(active))??rows.find(row=>row.includes(initial));
  if(!current)return;
  const item=current.includes(active)?active:initial;
  const column=current.indexOf(item);
  if(item.type==='range'){
    if(x || shoulder){
      item.value=Number(item.value)+(shoulder || 5*x);
      item.dispatchEvent(new Event('input',{bubbles:true}));
      item.dispatchEvent(new Event('change',{bubbles:true}));
    }
    if(!y)return focusItem(item);
  }
  if(confirm){
    focusItem(item);
    item.click();
  }else if(x && current.length>1){
    focusItem(current[wrap(column+x,current.length)]);
  }else if(y || x){
    const target=rows[wrap(rows.indexOf(current)+(y||x),rows.length)];
    const selected=target.find(el=>el.getAttribute('aria-pressed')==='true');
    focusItem(selected??target[preserveColumn?Math.min(column,target.length-1):0]);
  }
}
