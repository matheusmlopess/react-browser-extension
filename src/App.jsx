import { useState, useMemo } from "react";

const IRPF_TABLE = [
  { up: 2259.20,  rate: 0,     deduct: 0 },
  { up: 2826.65,  rate: 0.075, deduct: 169.44 },
  { up: 3751.05,  rate: 0.15,  deduct: 381.44 },
  { up: 4664.68,  rate: 0.225, deduct: 662.77 },
  { up: Infinity, rate: 0.275, deduct: 896.00 },
];
function calcIRPF(m) {
  for (const t of IRPF_TABLE) if (m <= t.up) return Math.max(0, m * t.rate - t.deduct);
  return 0;
}

const REGIMES = {
  ME_SIMPLES: {
    id:"ME_SIMPLES", label:"ME · Simples", color:"#0ea5e9",
    calcNet:(brl,fr)=>{ const das=brl*(fr?0.09:0.155); const inss=159; const pl=brl*0.28; const ir=Math.max(0,calcIRPF(pl-inss)); return brl-das-inss-ir-400; },
    effRate:(brl,fr)=>{ const das=brl*(fr?0.09:0.155); const inss=159; const pl=brl*0.28; const ir=Math.max(0,calcIRPF(pl-inss)); return (das+inss+ir+400)/brl; },
  },
  EPP_SIMPLES: {
    id:"EPP_SIMPLES", label:"EPP · Simples", color:"#8b5cf6",
    calcNet:(brl,fr)=>{ const das=brl*(fr?0.14:0.20); const inss=159; const pl=brl*0.28; const ir=Math.max(0,calcIRPF(pl-inss)); return brl-das-inss-ir-650; },
    effRate:(brl,fr)=>{ const das=brl*(fr?0.14:0.20); const inss=159; const pl=brl*0.28; const ir=Math.max(0,calcIRPF(pl-inss)); return (das+inss+ir+650)/brl; },
  },
  LTDA: {
    id:"LTDA", label:"LTDA · Lucro Presumido", color:"#10b981",
    calcNet:(brl)=>{ const presumido=brl*0.32; const irpjCsll=presumido*0.24; const pc=brl*0.0365; const iss=brl*0.03; const pl=brl*0.20; const ip=pl*0.20; const ie=pl*0.11; const ir=Math.max(0,calcIRPF(pl-ie)); return brl-irpjCsll-pc-iss-ip-ie-ir-1000; },
    effRate:(brl)=>{ const presumido=brl*0.32; const irpjCsll=presumido*0.24; const pc=brl*0.0365; const iss=brl*0.03; const pl=brl*0.20; const ip=pl*0.20; const ie=pl*0.11; const ir=Math.max(0,calcIRPF(pl-ie)); return (irpjCsll+pc+iss+ip+ie+ir+1000)/brl; },
  },
};

// Zaigo-specific contracts based on actual JD (principal/pod-lead scope)
const CONTRACTS = [
  {
    id:"zaigo_low",    label:"Zaigo · Low Ball",       tag:"⚠ REJECT",      tagColor:"#ef4444",
    usdMonth:5000,  eq4yr:0,       note:"They may open here. Below market for scope described.",
  },
  {
    id:"zaigo_mid",    label:"Zaigo · Their Target",   tag:"LIKELY OFFER",  tagColor:"#f59e0b",
    usdMonth:6500,  eq4yr:0,       note:"Probable opening offer. PJ no equity. Negotiate up.",
  },
  {
    id:"zaigo_cash",   label:"Zaigo · Your Floor",     tag:"MINIMUM ASK",   tagColor:"#0ea5e9",
    usdMonth:7500,  eq4yr:0,       note:"Cash-only, no equity. Non-negotiable floor given pod lead scope.",
  },
  {
    id:"zaigo_anchor", label:"Zaigo · Anchor Rate",    tag:"OPEN WITH THIS", tagColor:"#10b981",
    usdMonth:9000,  eq4yr:0,       note:"Open here. Gives room to land at $7.5–8K. Above ceiling justifiable for pod lead.",
  },
  {
    id:"zaigo_phantom",label:"Zaigo · Cash + Phantom", tag:"IF THEY PUSH EQUITY", tagColor:"#8b5cf6",
    usdMonth:7500,  eq4yr:75000,   note:"Only accept phantom if cash stays at floor + doubling the % they offer.",
  },
  {
    id:"zaigo_nso",    label:"Zaigo · Cash + Real NSO",tag:"BEST CASE",     tagColor:"#f59e0b",
    usdMonth:8000,  eq4yr:300000,  note:"Real NSOs via EOR, documented 409A. Rare at this stage but worth pushing.",
  },
];

function fmtBRL(n){ if(n>=1000000) return "R$"+(n/1000000).toFixed(2)+"M"; if(n>=1000) return "R$"+Math.round(n/1000)+"K"; return "R$"+Math.round(n); }
function fmtUSD(n){ if(n>=1000000) return "$"+(n/1000000).toFixed(1)+"M"; if(n>=1000) return "$"+Math.round(n/1000)+"K"; return "$"+Math.round(n); }
function pct(n){ return (n*100).toFixed(1)+"%" }

export default function App(){
  const [regime,setRegime]=useState("EPP_SIMPLES");
  const [fatorR,setFatorR]=useState(true);
  const [usdBrl,setUsdBrl]=useState(4.60);
  const [growth,setGrowth]=useState(12);
  const [selContract,setSelContract]=useState("zaigo_anchor");
  const [tab,setTab]=useState("overview");

  const reg = REGIMES[regime];
  const contract = CONTRACTS.find(c=>c.id===selContract);

  const projection = useMemo(()=> CONTRACTS.map(c=>{
    let cumNet=0, cumGross=0, cumUSD=0;
    const years=[];
    for(let yr=1;yr<=4;yr++){
      const gf=Math.pow(1+growth/100,yr-1);
      const musd=c.usdMonth*gf;
      const mbrl=musd*usdBrl;
      const r=REGIMES[regime];
      const net = (regime==="LTDA") ? r.calcNet(mbrl) : r.calcNet(mbrl,fatorR);
      const eff = (regime==="LTDA") ? r.effRate(mbrl) : r.effRate(mbrl,fatorR);
      const netYr=net*12; const grossYr=mbrl*12;
      const eqYr=c.eq4yr/4;
      cumNet+=netYr; cumGross+=grossYr; cumUSD+=musd*12;
      years.push({yr,musd:Math.round(musd),mbrl:Math.round(mbrl),net:Math.round(net),netYr:Math.round(netYr),grossYr:Math.round(grossYr),eqYr,eff});
    }
    const eqBRL=c.eq4yr*usdBrl;
    return {...c,years,cumNet,cumGross,cumUSD,total4yr:cumNet+eqBRL,eqBRL};
  }),[regime,fatorR,usdBrl,growth]);

  const selP=projection.find(p=>p.id===selContract);
  const maxTotal=Math.max(...projection.map(p=>p.total4yr));
  const worstTotal=Math.min(...projection.map(p=>p.total4yr));

  // Delta between anchor and likely offer — the negotiation prize
  const anchorP=projection.find(p=>p.id==="zaigo_anchor");
  const midP=projection.find(p=>p.id==="zaigo_mid");
  const negotiationPrize = anchorP.total4yr - midP.total4yr;

  return(
    <div style={{fontFamily:"'IBM Plex Mono','Courier New',monospace",background:"#06060f",minHeight:"100vh",color:"#c9d1d9"}}>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&display=swap');
      *{box-sizing:border-box;margin:0;padding:0;}

      .hdr{background:#0a0a18;border-bottom:1px solid #14142a;padding:20px 28px;}
      .hdr-tag{font-size:9px;color:#10b981;letter-spacing:4px;text-transform:uppercase;margin-bottom:5px;}
      .hdr-title{font-size:20px;font-weight:600;color:#fff;line-height:1.2;}
      .hdr-sub{font-size:10px;color:#3a3a5c;margin-top:3px;}

      .wrap{max-width:1100px;margin:0 auto;padding:20px 28px;}

      .prize-banner{
        background:linear-gradient(135deg,#0a1a12,#0a0a18);
        border:1px solid #10b98150;border-radius:6px;
        padding:16px 24px;margin-bottom:20px;
        display:flex;align-items:center;gap:20px;flex-wrap:wrap;
      }
      .prize-item{flex:1;min-width:140px;}
      .prize-key{font-size:9px;color:#4a4a6a;letter-spacing:2px;text-transform:uppercase;margin-bottom:3px;}
      .prize-val{font-size:18px;font-weight:600;}
      .prize-div{width:1px;background:#1a1a2e;align-self:stretch;}

      .tabs{display:flex;gap:0;border-bottom:1px solid #14142a;margin-bottom:20px;}
      .tab{padding:9px 16px;font-size:10px;letter-spacing:2px;text-transform:uppercase;cursor:pointer;color:#3a3a5c;border-bottom:2px solid transparent;transition:all .2s;}
      .tab:hover{color:#6a6a8c;}
      .tab.on{color:#10b981;border-bottom-color:#10b981;}

      .ctrl-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px;}
      .ctrl{background:#0a0a18;border:1px solid #14142a;border-radius:5px;padding:12px 14px;}
      .ctrl-lbl{font-size:9px;color:#4a4a6a;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;}
      .pills{display:flex;flex-wrap:wrap;gap:5px;}
      .pill{padding:4px 9px;border-radius:3px;font-size:10px;cursor:pointer;border:1px solid #1a1a2e;background:#0a0a18;color:#4a4a6a;transition:all .2s;}
      .pill.on{font-weight:600;}

      .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px;}
      .card{background:#0a0a18;border:1px solid #14142a;border-radius:5px;padding:14px;cursor:pointer;transition:all .2s;position:relative;}
      .card:hover{border-color:#2a2a4e;}
      .card.on{border-color:#10b981;background:#091410;}
      .card-tag{display:inline-block;font-size:8px;padding:2px 6px;border-radius:2px;letter-spacing:1px;margin-bottom:6px;font-weight:600;}
      .card-lbl{font-size:11px;font-weight:600;color:#e2e8f0;margin-bottom:4px;}
      .card-usd{font-size:22px;font-weight:600;color:#f59e0b;}
      .card-note{font-size:9px;color:#3a3a5a;margin-top:5px;line-height:1.4;}
      .card-4yr{font-size:11px;color:#0ea5e9;margin-top:6px;font-weight:500;}

      .yr-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px;}
      .ycard{background:#0a0a18;border:1px solid #14142a;border-radius:5px;padding:14px;}
      .ycard-hdr{font-size:9px;color:#4a4a6a;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;}
      .ycard-big{font-size:20px;font-weight:600;color:#fff;line-height:1;}
      .ycard-sub{font-size:9px;color:#4a4a6a;margin-bottom:10px;}
      .yrow{display:flex;justify-content:space-between;font-size:10px;padding:3px 0;border-bottom:1px solid #0f0f1f;}
      .yrow:last-child{border:none;}
      .yk{color:#4a4a6a;} .yv{color:#8a8aaa;} .yv.hi{color:#0ea5e9;} .yv.green{color:#10b981;} .yv.amber{color:#f59e0b;}

      .sum-bar{background:linear-gradient(135deg,#091410,#0a0a18);border:1px solid #10b98130;border-radius:5px;
        padding:18px 22px;display:flex;gap:20px;margin-bottom:20px;flex-wrap:wrap;align-items:center;}
      .si{flex:1;min-width:120px;} .sk{font-size:9px;color:#4a4a6a;letter-spacing:2px;text-transform:uppercase;margin-bottom:3px;}
      .sv{font-size:18px;font-weight:600;} .sdiv{width:1px;background:#1a1a2e;align-self:stretch;}

      .tbl{width:100%;border-collapse:collapse;font-size:11px;}
      .tbl th{text-align:left;padding:7px 10px;font-size:9px;letter-spacing:2px;text-transform:uppercase;
        color:#4a4a6a;border-bottom:1px solid #14142a;font-weight:400;}
      .tbl td{padding:9px 10px;border-bottom:1px solid #0a0a14;}
      .tbl tr:hover td{background:#0a0a18;}
      .tbl tr.best td{background:#091410;}

      .barw{height:3px;background:#1a1a2e;border-radius:2px;margin-top:5px;overflow:hidden;}
      .barf{height:100%;border-radius:2px;}

      .neg-box{background:#0a0a18;border:1px solid #14142a;border-radius:5px;padding:18px;margin-bottom:16px;}
      .neg-title{font-size:12px;font-weight:600;color:#e2e8f0;margin-bottom:12px;}
      .neg-row{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #0f0f1f;align-items:flex-start;}
      .neg-row:last-child{border:none;}
      .neg-step{width:22px;height:22px;border-radius:50%;background:#10b981;color:#000;
        font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
      .neg-content{flex:1;}
      .neg-head{font-size:12px;color:#e2e8f0;margin-bottom:3px;font-weight:500;}
      .neg-body{font-size:10px;color:#5a5a7a;line-height:1.5;}
      .neg-num{color:#f59e0b;}

      input[type=range]{-webkit-appearance:none;height:2px;background:#1a1a2e;border-radius:1px;outline:none;flex:1;}
      input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:11px;height:11px;border-radius:50%;background:#10b981;cursor:pointer;}
      .sl-row{display:flex;align-items:center;gap:8px;}
      .sl-val{font-size:11px;color:#10b981;min-width:55px;text-align:right;}

      .tog{width:32px;height:16px;background:#1a1a2e;border-radius:8px;cursor:pointer;position:relative;transition:background .2s;flex-shrink:0;}
      .tog.on{background:#10b981;}
      .tok{position:absolute;top:2px;left:2px;width:12px;height:12px;background:#fff;border-radius:50%;transition:left .2s;}
      .tog.on .tok{left:18px;}
      .tog-row{display:flex;align-items:center;gap:8px;}
      .tog-lbl{font-size:10px;color:#5a5a7a;}

      @media(max-width:768px){
        .ctrl-row{grid-template-columns:1fr;} .cards{grid-template-columns:1fr 1fr;} .yr-grid{grid-template-columns:1fr 1fr;}
        .wrap{padding:14px;} .sum-bar{flex-direction:column;} .prize-banner{flex-direction:column;}
      }
    `}</style>

    {/* Header */}
    <div className="hdr">
      <div className="hdr-tag">// zaigo.ai · AI Implementation Lead · principal-level scope</div>
      <div className="hdr-title">4-Year Negotiation Projection</div>
      <div className="hdr-sub">Pod lead · 2–3 engineers reporting · 5–10 clients · USD contract from Brazil · @R${usdBrl.toFixed(2)}</div>
    </div>

    <div className="wrap">

      {/* Negotiation Prize Banner */}
      <div className="prize-banner">
        <div className="prize-item">
          <div className="prize-key">Negotiation prize (4yr)</div>
          <div className="prize-val" style={{color:"#10b981"}}>{fmtBRL(negotiationPrize)}</div>
          <div style={{fontSize:9,color:"#4a4a6a",marginTop:2}}>anchor vs their likely offer</div>
        </div>
        <div className="prize-div"/>
        <div className="prize-item">
          <div className="prize-key">Their likely open</div>
          <div className="prize-val" style={{color:"#ef4444"}}>$6,500/mo</div>
          <div style={{fontSize:9,color:"#4a4a6a",marginTop:2}}>{fmtBRL(midP.cumNet)} net 4yr</div>
        </div>
        <div className="prize-div"/>
        <div className="prize-item">
          <div className="prize-key">Your anchor</div>
          <div className="prize-val" style={{color:"#10b981"}}>$9,000/mo</div>
          <div style={{fontSize:9,color:"#4a4a6a",marginTop:2}}>{fmtBRL(anchorP.cumNet)} net 4yr</div>
        </div>
        <div className="prize-div"/>
        <div className="prize-item">
          <div className="prize-key">Your floor (walk away)</div>
          <div className="prize-val" style={{color:"#f59e0b"}}>$7,500/mo</div>
          <div style={{fontSize:9,color:"#4a4a6a",marginTop:2}}>Principal-level minimum</div>
        </div>
        <div className="prize-div"/>
        <div className="prize-item">
          <div className="prize-key">Regime (current)</div>
          <div className="prize-val" style={{color:REGIMES[regime].color,fontSize:14}}>{REGIMES[regime].label}</div>
          <div style={{fontSize:9,color:"#4a4a6a",marginTop:2}}>Fator R: {fatorR?"ON (Anexo III)":"OFF (Anexo V)"}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {[["overview","Overview"],["yearly","Year by Year"],["compare","All Scenarios"],["negotiate","Negotiation Plan"]].map(([k,l])=>(
          <div key={k} className={`tab ${tab===k?"on":""}`} onClick={()=>setTab(k)}>{l}</div>
        ))}
      </div>

      {/* Controls */}
      <div className="ctrl-row">
        <div className="ctrl">
          <div className="ctrl-lbl">Tax Regime</div>
          <div className="pills">
            {Object.values(REGIMES).map(r=>(
              <button key={r.id} className={`pill ${regime===r.id?"on":""}`}
                style={regime===r.id?{background:r.color+"20",borderColor:r.color,color:r.color}:{}}
                onClick={()=>setRegime(r.id)}>{r.label}</button>
            ))}
          </div>
          <div style={{marginTop:10}}>
            <div className="tog-row">
              <div className={`tog ${fatorR?"on":""}`} onClick={()=>setFatorR(!fatorR)}><div className="tok"/></div>
              <span className="tog-lbl">Fator R {fatorR?"ON — Anexo III (~9%)":"OFF — Anexo V (~15.5%)"}</span>
            </div>
          </div>
        </div>
        <div className="ctrl">
          <div className="ctrl-lbl">USD → BRL</div>
          <div className="sl-row">
            <input type="range" min={3.5} max={6.5} step={0.05} value={usdBrl} onChange={e=>setUsdBrl(Number(e.target.value))}/>
            <span className="sl-val">R${usdBrl.toFixed(2)}</span>
          </div>
          <div style={{marginTop:10}}>
            <div className="ctrl-lbl" style={{marginBottom:6}}>Annual raise assumption</div>
            <div className="sl-row">
              <input type="range" min={0} max={25} step={1} value={growth} onChange={e=>setGrowth(Number(e.target.value))}/>
              <span className="sl-val">{growth}%/yr</span>
            </div>
          </div>
        </div>
        <div className="ctrl">
          <div className="ctrl-lbl">Quick reference · Yr1 net/mo by regime @$8K</div>
          {Object.values(REGIMES).map(r=>{
            const brl=8000*usdBrl;
            const net=(r.id==="LTDA")?r.calcNet(brl):r.calcNet(brl,fatorR);
            const eff=(r.id==="LTDA")?r.effRate(brl):r.effRate(brl,fatorR);
            return(
              <div key={r.id} style={{display:"flex",justifyContent:"space-between",fontSize:10,padding:"3px 0",borderBottom:"1px solid #0f0f1f"}}>
                <span style={{color:r.color}}>{r.label}</span>
                <span style={{color:"#e2e8f0"}}>{fmtBRL(net)}/mo <span style={{color:"#4a4a6a"}}>({pct(eff)} tax)</span></span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contract selector (not on negotiate tab) */}
      {tab!=="negotiate" && (
        <>
          <div style={{fontSize:9,color:"#4a4a6a",letterSpacing:"2px",textTransform:"uppercase",marginBottom:8}}>Zaigo Contract Scenarios</div>
          <div className="cards">
            {CONTRACTS.map(c=>{
              const p=projection.find(x=>x.id===c.id);
              return(
                <div key={c.id} className={`card ${selContract===c.id?"on":""}`} onClick={()=>setSelContract(c.id)}>
                  <div className="card-tag" style={{background:c.tagColor+"20",color:c.tagColor}}>{c.tag}</div>
                  <div className="card-lbl">{c.label}</div>
                  <div className="card-usd">${c.usdMonth.toLocaleString()}<span style={{fontSize:12,color:"#6a6a8a"}}>/mo</span></div>
                  {c.eq4yr>0 && <div style={{fontSize:10,color:"#8b5cf6",marginTop:3}}>+ {fmtUSD(c.eq4yr)} equity 4yr</div>}
                  <div className="card-4yr">4yr total: {fmtBRL(p.total4yr)}</div>
                  <div className="card-note">{c.note}</div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── OVERVIEW ── */}
      {tab==="overview" && selP && (()=>{
        const y1=selP.years[0]; const y4=selP.years[3];
        return(
          <>
            <div className="sum-bar">
              <div className="si"><div className="sk">4yr Cash Net</div><div className="sv" style={{color:"#10b981"}}>{fmtBRL(selP.cumNet)}</div><div style={{fontSize:9,color:"#4a4a6a"}}>{fmtUSD(selP.cumUSD)} gross USD</div></div>
              <div className="sdiv"/>
              <div className="si"><div className="sk">+ Equity 4yr</div><div className="sv" style={{color:selP.eqBRL>0?"#8b5cf6":"#2a2a4a"}}>{selP.eqBRL>0?fmtBRL(selP.eqBRL):"—"}</div></div>
              <div className="sdiv"/>
              <div className="si"><div className="sk">Total 4yr Value</div><div className="sv" style={{color:"#f59e0b"}}>{fmtBRL(selP.total4yr)}</div></div>
              <div className="sdiv"/>
              <div className="si"><div className="sk">Yr1 Net/mo</div><div className="sv" style={{color:"#0ea5e9"}}>{fmtBRL(y1.net)}</div><div style={{fontSize:9,color:"#4a4a6a"}}>eff tax {pct(y1.eff)}</div></div>
              <div className="sdiv"/>
              <div className="si"><div className="sk">Yr4 Net/mo</div><div className="sv" style={{color:"#0ea5e9"}}>{fmtBRL(y4.net)}</div><div style={{fontSize:9,color:"#4a4a6a"}}>eff tax {pct(y4.eff)}</div></div>
            </div>
            <div className="yr-grid">
              {selP.years.map(y=>(
                <div key={y.yr} className="ycard">
                  <div className="ycard-hdr">YEAR {y.yr} {y.yr>1&&<span style={{color:"#10b981"}}>+{growth*(y.yr-1)}% raise</span>}</div>
                  <div className="ycard-big">{fmtBRL(y.net)}</div>
                  <div className="ycard-sub">/mo net take-home</div>
                  <div className="yrow"><span className="yk">USD rate</span><span className="yv amber">${y.musd.toLocaleString()}/mo</span></div>
                  <div className="yrow"><span className="yk">BRL gross/mo</span><span className="yv">{fmtBRL(y.mbrl)}</span></div>
                  <div className="yrow"><span className="yk">Eff. tax</span><span className="yv" style={{color:y.eff>0.22?"#ef4444":y.eff>0.15?"#f59e0b":"#10b981"}}>{pct(y.eff)}</span></div>
                  <div className="yrow"><span className="yk">Net/year</span><span className="yv hi">{fmtBRL(y.netYr)}</span></div>
                  {y.eqYr>0&&<div className="yrow"><span className="yk">Equity vest/yr</span><span className="yv green">{fmtUSD(y.eqYr)}</span></div>}
                </div>
              ))}
            </div>
          </>
        );
      })()}

      {/* ── YEAR BY YEAR ── */}
      {tab==="yearly" && selP && (
        <div style={{overflowX:"auto"}}>
          <table className="tbl">
            <thead><tr>
              <th>Year</th><th>USD/mo</th><th>BRL Gross/mo</th><th>Eff. Tax</th>
              <th>Net/mo</th><th>Net/year</th><th>Equity/yr</th><th>Total value/yr</th>
            </tr></thead>
            <tbody>
              {selP.years.map(y=>(
                <tr key={y.yr}>
                  <td style={{color:"#f59e0b",fontWeight:600}}>Yr {y.yr}</td>
                  <td style={{color:"#e2e8f0"}}>${y.musd.toLocaleString()}</td>
                  <td>{fmtBRL(y.mbrl)}</td>
                  <td style={{color:y.eff>0.22?"#ef4444":y.eff>0.15?"#f59e0b":"#10b981"}}>{pct(y.eff)}</td>
                  <td style={{color:"#0ea5e9",fontWeight:600}}>{fmtBRL(y.net)}</td>
                  <td style={{color:"#0ea5e9"}}>{fmtBRL(y.netYr)}</td>
                  <td style={{color:"#8b5cf6"}}>{y.eqYr>0?fmtUSD(y.eqYr):"—"}</td>
                  <td style={{color:"#f59e0b",fontWeight:600}}>{fmtBRL(y.netYr+y.eqYr*usdBrl)}</td>
                </tr>
              ))}
              <tr style={{background:"#091410"}}>
                <td style={{color:"#10b981",fontWeight:600}} colSpan={5}>4-YEAR TOTALS</td>
                <td style={{color:"#10b981",fontWeight:600}}>{fmtBRL(selP.cumNet)}</td>
                <td style={{color:"#8b5cf6",fontWeight:600}}>{selP.eqBRL>0?fmtUSD(selP.years[0].eqYr*4):"—"}</td>
                <td style={{color:"#f59e0b",fontWeight:600,fontSize:14}}>{fmtBRL(selP.total4yr)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ── COMPARE ── */}
      {tab==="compare" && (
        <div style={{overflowX:"auto"}}>
          <table className="tbl">
            <thead><tr>
              <th>Scenario</th><th>USD/mo (Yr1)</th><th>Net/mo Yr1</th><th>Tax Yr1</th>
              <th>4yr Cash Net</th><th>4yr Equity</th><th>TOTAL 4yr</th><th>Delta vs Low Ball</th>
            </tr></thead>
            <tbody>
              {projection.slice().sort((a,b)=>b.total4yr-a.total4yr).map((p,i)=>{
                const c=CONTRACTS.find(x=>x.id===p.id);
                const isBest=i===0;
                const lowball=projection.find(x=>x.id==="zaigo_low");
                const delta=p.total4yr-lowball.total4yr;
                const barW=(p.total4yr/maxTotal)*100;
                return(
                  <tr key={p.id} className={isBest?"best":""}>
                    <td>
                      <div style={{fontWeight:600,color:isBest?"#10b981":"#c9d1d9",fontSize:11}}>{p.label}</div>
                      <div className="card-tag" style={{background:c.tagColor+"15",color:c.tagColor,padding:"1px 5px",borderRadius:2,fontSize:8,display:"inline-block",marginTop:2}}>{c.tag}</div>
                    </td>
                    <td style={{color:"#f59e0b"}}>${p.years[0].musd.toLocaleString()}</td>
                    <td style={{color:"#0ea5e9",fontWeight:600}}>{fmtBRL(p.years[0].net)}</td>
                    <td style={{color:p.years[0].eff>0.20?"#ef4444":"#6a6a8a"}}>{pct(p.years[0].eff)}</td>
                    <td>{fmtBRL(p.cumNet)}</td>
                    <td style={{color:p.eqBRL>0?"#8b5cf6":"#2a2a4a"}}>{p.eqBRL>0?fmtBRL(p.eqBRL):"—"}</td>
                    <td style={{fontWeight:600,color:"#f59e0b",fontSize:13}}>{fmtBRL(p.total4yr)}</td>
                    <td>
                      <div style={{color:"#10b981",fontSize:11,fontWeight:600}}>+{fmtBRL(delta)}</div>
                      <div className="barw"><div className="barf" style={{width:barW+"%",background:isBest?"#10b981":"#0ea5e9"}}/></div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{marginTop:12,fontSize:9,color:"#3a3a5c",lineHeight:1.6}}>
            Regime: {REGIMES[regime].label} · Fator R: {fatorR?"ON":"OFF"} · USD/BRL: {usdBrl.toFixed(2)} · Growth: {growth}%/yr · Equity = estimated exit, not guaranteed.
          </div>
        </div>
      )}

      {/* ── NEGOTIATE ── */}
      {tab==="negotiate" && (
        <>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
            <div className="neg-box">
              <div className="neg-title">📋 The Zaigo Context That Justifies Your Rate</div>
              {[
                ["Pod Lead scope","2–3 senior engineers report into you. That's a manager, not a contractor."],
                ["5–10 client accounts","Running 10 parallel accounts is principal consulting work. Bill rate at any firm: $200–300/hr."],
                ["Discovery → architecture → delivery","You own the full value chain, not one slice of it."],
                ["First PM hire","No playbook exists. You build the function from scratch. That's founding equity territory."],
                ["AI specialist premium","GenAI/agentic experience commands 12–18% premium over generic PM market in 2026."],
              ].map(([h,b],i)=>(
                <div key={i} className="neg-row">
                  <div className="neg-step">{i+1}</div>
                  <div className="neg-content"><div className="neg-head">{h}</div><div className="neg-body">{b}</div></div>
                </div>
              ))}
            </div>
            <div className="neg-box">
              <div className="neg-title">💬 Conversation Scripts</div>
              {[
                ["When they ask your rate","\"Given the pod lead scope — owning 5–10 clients, running a team of senior engineers, and being the first PM you've hired — I'm thinking $9,000/month. I'm open to structuring some of that as equity if the grant is properly documented.\""],
                ["When they come in at $6,500","\"I appreciate the offer. The cash rate is below what I need for this scope. Can we get to $7,500 minimum, and separately talk through equity documentation?\""],
                ["When they say budget is tight","\"Understood. If cash is constrained, I'd consider $7,500 + a signed NSO agreement with a 409A valuation and a defined fully-diluted percentage. A verbal equity promise doesn't change my cash floor.\""],
                ["When they push on equity","\"Happy to talk equity seriously. What's the current 409A? What's my fully diluted ownership? If you can document that, I can factor it in. Without those numbers, equity is speculative and can't offset cash.\""],
              ].map(([h,b],i)=>(
                <div key={i} className="neg-row">
                  <div className="neg-step" style={{background:"#0ea5e9"}}>{i+1}</div>
                  <div className="neg-content">
                    <div className="neg-head">{h}</div>
                    <div className="neg-body" style={{color:"#7a8aaa",fontStyle:"italic",marginTop:4}}>"{b}"</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="neg-box">
            <div className="neg-title">✅ Non-Negotiables Checklist · Get these in writing before signing</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 24px"}}>
              {[
                ["USD-denominated contract","BRL contracts expose you to FX risk. Non-negotiable."],
                ["Annual review clause","10–15% raise tied to performance or revenue milestone. LATAM AI salaries grow 12–18%/yr."],
                ["Scope definition","What decisions are yours vs founders'. Without this you're a coordinator."],
                ["Direct client access","Pod lead must have direct client contact. If gated, push back."],
                ["Equity: signed NSO agreement","Not a Notion page. A signed legal document with strike price."],
                ["409A valuation on record","Required to determine actual value of options. No 409A = no equity value."],
                ["Fully diluted % in writing","The number of options means nothing without total share count."],
                ["IP clause: your methods stay yours","SDD, agent frameworks, architectural patterns you bring = yours."],
              ].map(([h,b],i)=>(
                <div key={i} style={{display:"flex",gap:10,padding:"9px 0",borderBottom:"1px solid #0f0f1f",alignItems:"flex-start"}}>
                  <div style={{width:16,height:16,border:"1px solid #2a2a4a",borderRadius:3,flexShrink:0,marginTop:1,background:"#0a0a18"}}/>
                  <div><div style={{fontSize:11,color:"#e2e8f0",marginBottom:2}}>{h}</div><div style={{fontSize:9,color:"#4a4a6a",lineHeight:1.4}}>{b}</div></div>
                </div>
              ))}
            </div>
          </div>

          {/* Financial summary of negotiation prize */}
          <div className="neg-box" style={{borderColor:"#10b98140",background:"#091410"}}>
            <div className="neg-title" style={{color:"#10b981"}}>💰 What Fighting For Your Rate Is Worth</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
              {[
                ["Diff: anchor vs their offer (4yr)",fmtBRL(negotiationPrize),"#10b981","Fighting from $9K → landing at $7.5K still beats their $6.5K offer by "+fmtBRL(projection.find(p=>p.id==="zaigo_cash").total4yr-midP.total4yr)+" over 4 years."],
                ["If you accept $6.5K floor (4yr)",fmtBRL(midP.cumNet),"#ef4444","Below market for pod lead scope. Every month you delay negotiating costs "+fmtBRL((projection.find(p=>p.id==="zaigo_cash").years[0].net-midP.years[0].net))+"/mo."],
                ["Floor $7.5K vs $6.5K offer (4yr)",fmtBRL(projection.find(p=>p.id==="zaigo_cash").total4yr-midP.total4yr),"#f59e0b","This is the minimum you leave on the table by not holding your floor. One negotiation conversation."],
              ].map(([k,v,c,note],i)=>(
                <div key={i} style={{padding:14,background:"#0a0a18",borderRadius:4,border:"1px solid #1a1a2e"}}>
                  <div style={{fontSize:9,color:"#4a4a6a",letterSpacing:1,textTransform:"uppercase",marginBottom:6}}>{k}</div>
                  <div style={{fontSize:22,fontWeight:700,color:c,marginBottom:6}}>{v}</div>
                  <div style={{fontSize:9,color:"#4a4a6a",lineHeight:1.5}}>{note}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
    </div>
  );
}
