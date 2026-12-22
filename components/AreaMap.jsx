'use client'
import {useEffect,useRef,useState} from 'react'

/* Real interactive map: Leaflet (self-hosted in /public/leaflet) + CARTO light tiles on OpenStreetMap data.
   No API key. Leaflet itself is only fetched once the section is about to be seen. */
const TILE='https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
const ATTR='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>'

let lib=null
function loadLeaflet(){
  if(lib)return lib
  lib=new Promise((res,rej)=>{
    if(!document.querySelector('link[data-leaflet]')){
      const l=document.createElement('link')
      l.rel='stylesheet';l.href='/leaflet/leaflet.css';l.setAttribute('data-leaflet','')
      document.head.appendChild(l)
    }
    if(window.L)return res(window.L)
    const s=document.createElement('script')
    s.src='/leaflet/leaflet.js';s.async=true
    s.onload=()=>window.L?res(window.L):rej(new Error('leaflet missing'))
    s.onerror=()=>rej(new Error('leaflet failed to load'))
    document.head.appendChild(s)
  })
  return lib
}

const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))

export default function AreaMap({points,active=-1,hover=-1,onPick}){
  const box=useRef(null),map=useRef(null),marks=useRef([]),started=useRef(false),first=useRef(true)
  const pick=useRef(onPick);pick.current=onPick
  const act=useRef(active),hov=useRef(hover)
  const [status,setStatus]=useState('idle')

  const paint=()=>{
    marks.current.forEach((mk,i)=>{
      const ic=mk&&mk._icon
      if(!ic)return
      const p=points[i]||{}
      ic.classList.toggle('on',p.idx!==undefined&&p.idx===act.current)
      ic.classList.toggle('hover',p.idx!==undefined&&p.idx===hov.current)
    })
  }

  useEffect(()=>{
    const el=box.current
    if(!el||started.current)return
    let dead=false,ro=null
    const start=()=>{
      if(started.current||dead)return
      started.current=true
      setStatus('loading')
      loadLeaflet().then(L=>{
        if(dead||!box.current)return
        const m=L.map(box.current,{scrollWheelZoom:false,dragging:!L.Browser.mobile,zoomControl:true,attributionControl:true,center:[-31.96,115.87],zoom:11})
        map.current=m
        L.tileLayer(TILE,{attribution:ATTR,subdomains:'abcd',maxZoom:19,detectRetina:true}).addTo(m)
        const all=[]
        points.forEach((p,i)=>{
          const icon=L.divIcon({className:`am-ico${p.mini?' mini':''}`,html:`<span class="am-dot"></span><span class="am-lab">${esc(p.n)}</span>`,iconSize:[18,18],iconAnchor:[9,9]})
          const mk=L.marker([p.lat,p.lng],{icon,title:p.n,riseOnHover:true,keyboard:true}).addTo(m)
          mk.bindPopup(`<b>${esc(p.n)}</b><span>${esc(p.a)}</span>`,{closeButton:false,offset:[0,-8],className:'am-pop',autoPanPadding:[26,26]})
          mk.on('click',()=>{if(p.idx!==undefined&&pick.current)pick.current(p.idx)})
          marks.current[i]=mk
          all.push([p.lat,p.lng])
        })
        if(all.length)m.fitBounds(all,{padding:[36,36]})
        m.on('popupopen',e=>{const c=e.popup.getElement();if(c)c.classList.add('am-pop-open')})
        paint()
        setStatus('ready')
        setTimeout(()=>{if(map.current)map.current.invalidateSize()},250)
        if(typeof ResizeObserver!=='undefined'){
          ro=new ResizeObserver(()=>{if(map.current)map.current.invalidateSize()})
          ro.observe(box.current)
        }
      }).catch(()=>{if(!dead)setStatus('fail')})
    }
    let io=null
    if(typeof IntersectionObserver!=='undefined'){
      io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){start();io.disconnect()}})},{rootMargin:'300px 0px',threshold:0.01})
      io.observe(el)
    }else start()
    return ()=>{
      dead=true
      if(io)io.disconnect()
      if(ro)ro.disconnect()
      if(map.current){map.current.remove();map.current=null}
      marks.current=[]
      started.current=false
      lib=null
    }
  },[]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{
    act.current=active
    paint()
    const p=points.find(x=>x.idx===active)
    if(!p||!map.current)return
    if(first.current){first.current=false;return}
    map.current.flyTo([p.lat,p.lng],Math.max(map.current.getZoom(),13),{duration:.9})
    const mk=marks.current[points.indexOf(p)]
    if(mk&&!mk.isPopupOpen())mk.openPopup()
  },[active]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{hov.current=hover;paint()},[hover]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="amap">
    <div ref={box} className="amap-c" role="region" aria-label="Map of Alder Kitchens service areas across Perth"/>
    {status!=='ready'&&<div className="amap-load">{status==='fail'?'Map could not load — check your connection.':'Loading map…'}</div>}
  </div>
}
