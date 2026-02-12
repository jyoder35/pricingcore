/* pricingcore.js
   AZM PricingCore — UI-agnostic pricing + payment engine
   Exposes: window.PricingCore.calculateQuote(inputs, apiData, options)
*/
(function(){
  "use strict";

  function clamp(n, lo, hi){
    n = Number(n);
    if (!isFinite(n)) return lo;
    return Math.max(lo, Math.min(hi, n));
  }

  // -----------------------------
  // Conventional LLPAs (DU/LP)
  // -----------------------------
  const LLPA_PURCHASE = {
    "FICO >=780": {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.0,"70.01-75.00%":0.0,"75.01-80.00%":0.375,"80.01-85.00%":0.375,"85.01-90.00%":0.25,"90.01-95.00%":0.25,"95.01-97.00%":0.125},
    "760-779":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.0,"70.01-75.00%":0.25,"75.01-80.00%":0.625,"80.01-85.00%":0.625,"85.01-90.00%":0.5,"90.01-95.00%":0.5,"95.01-97.00%":0.25},
    "740-759":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.125,"70.01-75.00%":0.375,"75.01-80.00%":0.875,"80.01-85.00%":1.0,"85.01-90.00%":0.75,"90.01-95.00%":0.625,"95.01-97.00%":0.5},
    "720-739":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.25,"70.01-75.00%":0.75,"75.01-80.00%":1.25,"80.01-85.00%":1.25,"85.01-90.00%":1.0,"90.01-95.00%":0.875,"95.01-97.00%":0.75},
    "700-719":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.375,"70.01-75.00%":0.875,"75.01-80.00%":1.375,"80.01-85.00%":1.5,"85.01-90.00%":1.25,"90.01-95.00%":1.125,"95.01-97.00%":0.875},
    "680-699":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.625,"70.01-75.00%":1.125,"75.01-80.00%":1.75,"80.01-85.00%":1.875,"85.01-90.00%":1.5,"90.01-95.00%":1.375,"95.01-97.00%":1.125},
    "660-679":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.75,"70.01-75.00%":1.375,"75.01-80.00%":1.875,"80.01-85.00%":2.125,"85.01-90.00%":1.75,"90.01-95.00%":1.625,"95.01-97.00%":1.25},
    "640-659":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":1.125,"70.01-75.00%":1.5,"75.01-80.00%":2.25,"80.01-85.00%":2.5,"85.01-90.00%":2.0,"90.01-95.00%":1.875,"95.01-97.00%":1.5},
    "<= 639":     {"<=30.00%":0.0,"30.01-60.00%":0.125,"60.01-70.00%":1.5,"70.01-75.00%":2.125,"75.01-80.00%":2.75,"80.01-85.00%":2.875,"85.01-90.00%":2.625,"90.01-95.00%":2.25,"95.01-97.00%":1.75}
  };
  const LLPA_RATE_TERM = {
    "FICO >=780": {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.0,"70.01-75.00%":0.125,"75.01-80.00%":0.5,"80.01-85.00%":0.625,"85.01-90.00%":0.5,"90.01-95.00%":0.375,"95.01-97.00%":0.0},
    "760-779":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.125,"70.01-75.00%":0.375,"75.01-80.00%":0.875,"80.01-85.00%":1.0,"85.01-90.00%":0.75,"90.01-95.00%":0.625,"95.01-97.00%":0.0},
    "740-759":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.25,"70.01-75.00%":0.75,"75.01-80.00%":1.125,"80.01-85.00%":1.375,"85.01-90.00%":1.125,"90.01-95.00%":1.0,"95.01-97.00%":0.0},
    "720-739":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.5,"70.01-75.00%":1.0,"75.01-80.00%":1.625,"80.01-85.00%":1.75,"85.01-90.00%":1.5,"90.01-95.00%":1.25,"95.01-97.00%":0.0},
    "700-719":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.625,"70.01-75.00%":1.25,"75.01-80.00%":1.875,"80.01-85.00%":2.125,"85.01-90.00%":1.75,"90.01-95.00%":1.625,"95.01-97.00%":0.0},
    "680-699":    {"<=30.00%":0.0,"30.01-60.00%":0.0,"60.01-70.00%":0.875,"70.01-75.00%":1.625,"75.01-80.00%":2.25,"80.01-85.00%":2.5,"85.01-90.00%":2.125,"90.01-95.00%":1.75,"95.01-97.00%":0.0},
    "660-679":    {"<=30.00%":0.0,"30.01-60.00%":0.125,"60.01-70.00%":1.125,"70.01-75.00%":1.875,"75.01-80.00%":2.5,"80.01-85.00%":3.0,"85.01-90.00%":2.375,"90.01-95.00%":2.125,"95.01-97.00%":0.0},
    "640-659":    {"<=30.00%":0.0,"30.01-60.00%":0.25,"60.01-70.00%":1.375,"70.01-75.00%":2.125,"75.01-80.00%":2.875,"80.01-85.00%":3.375,"85.01-90.00%":2.875,"90.01-95.00%":2.5,"95.01-97.00%":0.0},
    "<= 639":     {"<=30.00%":0.0,"30.01-60.00%":0.375,"60.01-70.00%":1.75,"70.01-75.00%":2.5,"75.01-80.00%":3.5,"80.01-85.00%":3.875,"85.01-90.00%":3.625,"90.01-95.00%":2.5,"95.01-97.00%":0.0}
  };
  const LLPA_CASH_OUT = {
    "FICO >=780": {"<=30.00%":0.375,"30.01-60.00%":0.375,"60.01-70.00%":0.625,"70.01-75.00%":0.875,"75.01-80.00%":1.375},
    "760-779":    {"<=30.00%":0.375,"30.01-60.00%":0.375,"60.01-70.00%":0.875,"70.01-75.00%":1.25,"75.01-80.00%":1.875},
    "740-759":    {"<=30.00%":0.375,"30.01-60.00%":0.375,"60.01-70.00%":1.0,"70.01-75.00%":1.625,"75.01-80.00%":2.375},
    "720-739":    {"<=30.00%":0.375,"30.01-60.00%":0.5,"60.01-70.00%":1.375,"70.01-75.00%":2.0,"75.01-80.00%":2.75},
    "700-719":    {"<=30.00%":0.375,"30.01-60.00%":0.5,"60.01-70.00%":1.625,"70.01-75.00%":2.625,"75.01-80.00%":3.25},
    "680-699":    {"<=30.00%":0.375,"30.01-60.00%":0.625,"60.01-70.00%":2.0,"70.01-75.00%":2.875,"75.01-80.00%":3.75},
    "660-679":    {"<=30.00%":0.375,"30.01-60.00%":0.875,"60.01-70.00%":2.75,"70.01-75.00%":4.0,"75.01-80.00%":4.75},
    "640-659":    {"<=30.00%":0.375,"30.01-60.00%":1.375,"60.01-70.00%":3.125,"70.01-75.00%":4.625,"75.01-80.00%":5.125},
    "<= 639":     {"<=30.00%":0.375,"30.01-60.00%":1.375,"60.01-70.00%":3.375,"70.01-75.00%":4.875,"75.01-80.00%":5.125}
  };

  const LTV_BANDS_PUR_RT = [
    { max: 30.00, label: "<=30.00%" },
    { max: 60.00, label: "30.01-60.00%" },
    { max: 70.00, label: "60.01-70.00%" },
    { max: 75.00, label: "70.01-75.00%" },
    { max: 80.00, label: "75.01-80.00%" },
    { max: 85.00, label: "80.01-85.00%" },
    { max: 90.00, label: "85.01-90.00%" },
    { max: 95.00, label: "90.01-95.00%" },
    { max: 97.00, label: "95.01-97.00%" }
  ];
  const LTV_BANDS_CASHOUT = [
    { max: 30.00, label: "<=30.00%" },
    { max: 60.00, label: "30.01-60.00%" },
    { max: 70.00, label: "60.01-70.00%" },
    { max: 75.00, label: "70.01-75.00%" },
    { max: 80.00, label: "75.01-80.00%" }
  ];

  function ficoBand(fico){
    if (fico >= 780) return "FICO >=780";
    if (fico >= 760) return "760-779";
    if (fico >= 740) return "740-759";
    if (fico >= 720) return "720-739";
    if (fico >= 700) return "700-719";
    if (fico >= 680) return "680-699";
    if (fico >= 660) return "660-679";
    if (fico >= 640) return "640-659";
    return "<= 639";
  }
  function ltvBand(ltv, bands){
    for (const b of bands){
      if (ltv <= b.max + 1e-9) return b.label;
    }
    return bands[bands.length-1].label;
  }
  function llpaPointsConv(txn, fico, ltv){
    const f = ficoBand(fico);
    if (txn === "purchase"){
      const l = ltvBand(ltv, LTV_BANDS_PUR_RT);
      return (LLPA_PURCHASE[f] && typeof LLPA_PURCHASE[f][l] === "number") ? LLPA_PURCHASE[f][l] : 0;
    }
    if (txn === "rt_refi"){
      const l = ltvBand(ltv, LTV_BANDS_PUR_RT);
      return (LLPA_RATE_TERM[f] && typeof LLPA_RATE_TERM[f][l] === "number") ? LLPA_RATE_TERM[f][l] : 0;
    }
    if (txn === "co_refi"){
      if (ltv > 80.0 + 1e-9) return null;
      const l = ltvBand(ltv, LTV_BANDS_CASHOUT);
      return (LLPA_CASH_OUT[f] && typeof LLPA_CASH_OUT[f][l] === "number") ? LLPA_CASH_OUT[f][l] : 0;
    }
    return 0;
  }

  // Government FICO adjusters (points)
  const FHA_FICO_PTS = { lt600: 2.000, b600_619: 1.400, b620_639: 0.750, b640_659: 0.350, ge660: 0.000 };
  const VA_FICO_PTS  = { lt620: 0.750, b620_639: 0.750, b640_699: 0.000, ge700: -0.125 };

  function fhaFicoAdjPts(fico){
    if (fico < 600) return FHA_FICO_PTS.lt600;
    if (fico <= 619) return FHA_FICO_PTS.b600_619;
    if (fico <= 639) return FHA_FICO_PTS.b620_639;
    if (fico <= 659) return FHA_FICO_PTS.b640_659;
    return FHA_FICO_PTS.ge660;
  }
  function vaFicoAdjPts(fico){
    if (fico < 620) return VA_FICO_PTS.lt620;
    if (fico <= 639) return VA_FICO_PTS.b620_639;
    if (fico <= 699) return VA_FICO_PTS.b640_699;
    return VA_FICO_PTS.ge700;
  }

  function pickApiNode(apiData, program){
    if (program === "conv") return apiData.conv30Purchase || null;
    if (program === "fha") return apiData.FHA30 || apiData.fha30 || null;
    if (program === "va")  return apiData.VA30  || apiData.va30  || null;
    return null;
  }

  function pmtPI(loan, annualRatePct, years){
    const r=(annualRatePct/100)/12, n=years*12;
    if (r===0) return loan/n;
    return loan*(r*Math.pow(1+r,n))/(Math.pow(1+r,n)-1);
  }

  function estPMIannualRate(ltv, fico){
    if (ltv <= 80) return 0;
    let base;
    if (ltv > 95) base = 0.0100;
    else if (ltv > 90) base = 0.0075;
    else if (ltv > 85) base = 0.0055;
    else base = 0.0040;

    if (fico >= 780) base *= 0.85;
    else if (fico >= 740) base *= 1.00;
    else if (fico >= 700) base *= 1.20;
    else if (fico >= 660) base *= 1.45;
    else base *= 1.75;

    return base;
  }

  // FHA / VA fees
  function fhaUfmipAmt(baseLoan){ return baseLoan * 0.0175; }
  function fhaAnnualMipMonthly(baseLoan, annualRatePct){
    const r = Number(annualRatePct);
    if (!isFinite(r) || r <= 0) return 0;
    return (baseLoan * (r/100)) / 12;
  }

  function vaFundingFeeRate(txn, useType, downPct){
    if (txn === "irrrl") return 0.50;
    const dp = clamp(downPct, 0, 100);

    if (txn === "purchase"){
      if (useType === "first"){
        if (dp < 5) return 2.15;
        if (dp < 10) return 1.50;
        return 1.25;
      } else {
        if (dp < 5) return 3.30;
        if (dp < 10) return 1.50;
        return 1.25;
      }
    }

    if (useType === "first") return 2.15;
    return 3.30;
  }

  function vaFundingFeeAmt(baseLoan, opts){
    if (opts?.vaExempt === true) return 0;
    const rate = vaFundingFeeRate(opts?.txn, opts?.vaUse || "first", Number(opts?.vaDownPct || 0));
    return baseLoan * (rate/100);
  }

  function calculateQuote(inputs, apiData, options){
    const x = Object.assign({}, inputs);
    const opts = Object.assign({}, options);

    const node = pickApiNode(apiData, x.program);
    if (!node || typeof node.rate0ptLPC !== "number" || !node.slopes){
      return { ok:false, error:"API missing expected fields for this program (rate0ptLPC + slopes.*)." };
    }

    const baseRate0pt = node.rate0ptLPC;
    const rppBelow = node.slopes?.belowPar?.ratePerPoint ?? node.slopes?.nearPar?.ratePerPoint;
    const rppAbove = node.slopes?.abovePar?.ratePerPoint ?? node.slopes?.nearPar?.ratePerPoint;

    if (typeof rppBelow !== "number" || typeof rppAbove !== "number"){
      return { ok:false, error:"API slopes missing for this program." };
    }

    const llpaPts = (x.program === "conv") ? llpaPointsConv(x.txn, x.fico, x.ltv) : 0;
    if (llpaPts === null){
      return { ok:false, error:"Cash-Out pricing is capped at 80% LTV." };
    }

    const govFicoPts =
      (x.program === "fha") ? fhaFicoAdjPts(x.fico) :
      (x.program === "va")  ? vaFicoAdjPts(x.fico)  :
      0;

    const llpaRateBump = (Number(llpaPts) || 0) * rppAbove;
    const govFicoRateBump = (Number(govFicoPts) || 0) * rppAbove;
    const borrowerRateReduction = (Number(x.borrowerPts) || 0) * rppBelow;

    const noteRate = baseRate0pt + llpaRateBump + govFicoRateBump - borrowerRateReduction;

    const miOn = (String(x.showMI) === "yes");

    let totalLoan = x.loan;
    let monthlyMI = 0;
    let miType = "none";

    if (x.program === "conv"){
      const pmiAnnual = miOn ? estPMIannualRate(x.ltv, x.fico) : 0;
      monthlyMI = miOn ? (x.loan * pmiAnnual / 12) : 0;
      miType = miOn ? "pmi" : "off";
    }

    if (x.program === "fha"){
      const ufmip = fhaUfmipAmt(x.loan);
      if ((opts.fhaUfmipMode || "finance") === "finance"){
        totalLoan = x.loan + ufmip;
      }
      if (miOn){
        const annualMipRate = Number(opts.fhaAnnualMipRate ?? 0.55);
        monthlyMI = fhaAnnualMipMonthly(x.loan, annualMipRate);
        miType = "mip";
      } else {
        monthlyMI = 0;
        miType = "off";
      }
    }

    if (x.program === "va"){
      const ff = vaFundingFeeAmt(x.loan, {
        txn: x.txn,
        vaExempt: (opts.vaExempt === true),
        vaUse: opts.vaUse || "first",
        vaDownPct: Number(opts.vaDownPct || 0)
      });
      if ((opts.vaFinanceFee || "finance") === "finance"){
        totalLoan = x.loan + ff;
      }
      monthlyMI = 0;
      miType = "none";
    }

    const monthlyPI = pmtPI(totalLoan, noteRate, 30);
    const monthlyTax = (Number(x.taxes || 0) / 12);
    const monthlyIns = (Number(x.ins || 0) / 12);
    const monthlyHOA = Number(x.hoa || 0);

    const totalPayment = monthlyPI + monthlyMI + monthlyTax + monthlyIns + monthlyHOA;

    return {
      ok: true,
      noteRate,
      totalLoan,
      monthlyPI,
      monthlyMI,
      totalPayment,
      llpaPoints: Number(llpaPts) || 0,
      govFicoPoints: Number(govFicoPts) || 0,
      miType,
      debug: {
        rppBelow, rppAbove,
        baseRate0pt,
        llpaRateBump,
        govFicoRateBump,
        borrowerRateReduction
      }
    };
  }

  window.PricingCore = { calculateQuote };
})();
