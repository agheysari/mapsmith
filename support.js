/* Mapsmith: after a file is saved, a small note under the status line with a Buy Me a Coffee button.
   × hides it until the next save; "Don't show this again" hides it for good in this browser.
   The button image is fetched from Buy Me a Coffee only when the note is first shown. */
function coffee(){
  const OFF='mapsmith.coffee.off';
  try{if(localStorage.getItem(OFF))return}catch(e){}
  let box=document.getElementById('coffee');
  if(!box){
    const st=document.createElement('style');
    st.textContent=`.coffee{position:relative;margin-top:12px;padding:12px 14px;border:1px solid var(--rule);border-radius:8px;background:var(--field);font-size:14px;color:var(--mut)}
.coffee p{margin:0 30px 10px 0}
.coffee a{display:inline-block;line-height:0}.coffee img{height:40px;width:auto}
.coffee button{min-height:0;border:0;background:none;color:var(--mut);font-weight:400;cursor:pointer}
.coffee .cx{position:absolute;top:4px;right:4px;padding:4px 10px;font-size:20px;line-height:1}
.coffee .never{display:block;margin-top:8px;padding:0;font-size:13px;text-decoration:underline}
.coffee button:hover{color:var(--ink)}`;
    document.head.appendChild(st);
    box=document.createElement('div');box.id='coffee';box.className='coffee';
    box.innerHTML=`<p>If Mapsmith saved you some time, you can buy me a coffee.</p>
<a href="https://buymeacoffee.com/agheysari" target="_blank" rel="noopener"><img alt="Buy me a coffee" src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"></a>
<button type="button" class="cx" aria-label="Hide this note">×</button>
<button type="button" class="never">Don’t show this again</button>`;
    box.querySelector('.cx').onclick=()=>{box.hidden=true};
    box.querySelector('.never').onclick=()=>{try{localStorage.setItem(OFF,'1')}catch(e){}box.remove()};
    document.getElementById('status').after(box);
  }
  box.hidden=false;
}
