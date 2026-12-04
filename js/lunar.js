/**
 * lunar.js - 農曆/陰曆轉換工具 + 天干地支 + 節氣
 * Covers 1900-2100
 */

const Lunar = (() => {
  // 天干
  const TIAN_GAN = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
  // 地支
  const DI_ZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  // 生肖
  const SHENG_XIAO = ['鼠','牛','虎','兔','龍','蛇','馬','羊','猴','雞','狗','豬'];
  // 天干五行
  const GAN_WUXING = ['木','木','火','火','土','土','金','金','水','水'];
  // 地支五行
  const ZHI_WUXING = ['水','土','木','木','土','火','火','土','金','金','土','水'];
  // 地支藏干
  const ZHI_CANG_GAN = [
    ['癸'],           // 子
    ['己','癸','辛'], // 丑
    ['甲','丙','戊'], // 寅
    ['乙'],           // 卯
    ['戊','乙','癸'], // 辰
    ['丙','庚','戊'], // 巳
    ['丁','己'],      // 午
    ['己','丁','乙'], // 未
    ['庚','壬','戊'], // 申
    ['辛'],           // 酉
    ['戊','辛','丁'], // 戌
    ['壬','甲'],      // 亥
  ];

  // 五行名 for display
  const WUXING_NAMES = ['金','木','水','火','土'];

  // 六十甲子
  const JIA_ZI_60 = [];
  for (let i = 0; i < 60; i++) {
    JIA_ZI_60.push(TIAN_GAN[i % 10] + DI_ZHI[i % 12]);
  }

  // 節氣數據 (每年24節氣的日期) - 使用算法近似
  // 節 (odd index in 24 solar terms) are month boundaries for bazi
  // 立春=0, 雨水=1, 驚蟄=2, 春分=3, 清明=4, 穀雨=5, 立夏=6, 小滿=7,
  // 芒種=8, 夏至=9, 小暑=10, 大暑=11, 立秋=12, 處暑=13, 白露=14, 秋分=15,
  // 寒露=16, 霜降=17, 立冬=18, 小雪=19, 大雪=20, 冬至=21, 小寒=22, 大寒=23

  // Solar term names (starting from 小寒)
  const SOLAR_TERMS = [
    '小寒','大寒','立春','雨水','驚蟄','春分',
    '清明','穀雨','立夏','小滿','芒種','夏至',
    '小暑','大暑','立秋','處暑','白露','秋分',
    '寒露','霜降','立冬','小雪','大雪','冬至'
  ];

  // 節氣 that mark month boundaries (節, not 氣)
  // Index in SOLAR_TERMS: 2(立春),4(驚蟄),6(清明),8(立夏),10(芒種),12(小暑),14(立秋),16(白露),18(寒露),20(立冬),22(大雪),0(小寒)
  // These correspond to months 1-12 (寅月 to 丑月)

  /**
   * Calculate approximate Julian Day Number for a solar term
   * Based on VSOP87 simplified formula
   */
  // JIEQI_TABLE_FIX 20261205：1899–2101 每年 24 節氣精確時刻（北京時間，到分鐘），
  // 由 lunar_python 產生（秒數無條件進位到下一分鐘，與「該分鐘 00 秒出生」比對一致）。每年一段以 ; 分隔；第一個值＝該年小寒距 1900-01-01 00:00 的分鐘數，
  // 其後 23 個值＝與前一節氣相差的分鐘數，全部 base36。
  const JIEQI_TABLE_START = 1899;
  const JIEQI_TABLE_RAW = '-b466,gcw,get,ghd,glj,gpv,gvb,h0d,h5p,ha0,hdu,hg5,hhc,hgx,hf5,hc5,h7v,h37,gxp,gsn,gng,gje,gfs,gds;5ng,gd5,gej,ghm,gl8,gq6,gv1,h0n,h5g,ha9,hdm,hgd,hh7,hh2,hf2,hc5,h7x,h34,gxt,gsi,gnk,gj8,gfw,gdm;bfh6,gcz,gen,ghh,gle,gq1,gv9,h0h,h5p,ha2,hdw,hg3,hhg,hgs,hfb,hbx,h83,h2y,gxy,gsg,gno,gj7,gfz,gdk;mpb4,gcw,ger,ghd,glg,gpx,gv9,h0f,h5m,ha3,hdq,hg8,hh7,hgz,hf1,hc7,h7t,h39,gxq,gsq,gni,gji,gfu,gdu;xz4w,gd6,gei,ghl,gl6,gq4,guz,h0l,h5f,ha8,hdm,hg9,hh8,hgy,hf5,hc2,h81,h31,gxy,gsi,gnq,gj8,gg2,gdl;198yq,gcw,ger,ghc,glf,gpv,gv8,h0c,h5o,h9y,hdw,hg3,hhg,hgu,hfa,hc1,h81,h33,gxv,gsk,gnl,gjb,gfy,gdo;1kisg,gd0,geo,ghh,gld,gq0,gv5,h0h,h5j,ha5,hdm,hga,hh4,hh2,hez,hc8,h7t,h38,gxq,gso,gni,gjf,gfu,gdt;1vsm2,gd6,gek,ghn,gla,gq4,gv3,h0k,h5h,ha4,hdo,hg5,hha,hgt,hf7,hby,h83,h2y,gy0,gsg,gns,gj7,gg4,gdk;272g0,gcv,ges,ghc,glh,gpt,gva,h0b,h5o,h9y,hdt,hg2,hhd,hgu,hf6,hc4,h7z,h36,gxu,gsp,gnl,gjg,gfv,gds;2ic9q,gd3,gej,ghi,gl8,gq2,gv0,h0k,h5f,ha8,hdl,hgc,hh4,hh3,hf0,hc6,h7w,h36,gxs,gsm,gnm,gjc,gfx,gdq;2tm3a,gd1,gem,ghi,gla,gq0,gv5,h0g,h5l,ha2,hdt,hg4,hhe,hgt,hfa,hbx,h83,h2y,gxz,gsf,gnr,gj7,gg2,gdl;34vx2,gcx,get,ghd,glg,gpu,gv8,h0b,h5m,h9z,hdq,hg4,hh9,hgx,hf3,hc6,h7v,h38,gxr,gsq,gni,gjh,gfu,gdv;3g5ql,gd7,gej,ghm,gl6,gq4,guy,h0j,h5d,ha6,hdj,hga,hh5,hh0,hf4,hc4,h81,h34,gxx,gsk,gno,gj9,gg0,gdm;3rfk8,gcy,geo,ghe,gld,gpx,gv7,h0c,h5n,h9y,hdu,hg1,hhg,hgt,hfc,hc0,h84,h32,gxz,gsj,gnp,gja,gfy,gdm;42pdy,gcy,gen,ghe,glc,gpx,gv6,h0f,h5k,ha3,hdo,hg8,hh5,hh1,hf0,hc9,h7u,h3a,gxr,gsr,gnj,gji,gfu,gdt;4dz7j,gd5,gei,ghk,gl6,gq3,guz,h0k,h5f,ha5,hdm,hg7,hh9,hgv,hf7,hc0,h83,h31,gy1,gsj,gnu,gj9,gg5,gdl;4p91h,gcv,geq,gha,gld,gpr,gv6,h07,h5m,h9w,hdu,hg1,hhe,hgv,hf9,hc3,h83,h36,gxx,gsp,gno,gjg,gfy,gds;50iv4,gd2,gek,ghg,gl8,gpx,guz,h0f,h5d,ha4,hdk,hgb,hh5,hh4,hf1,hca,h7w,h3a,gxt,gsq,gnl,gjf,gfx,gds;5bsom,gd4,gek,ghj,gl8,gq1,gv0,h0g,h5g,ha1,hdp,hg3,hhc,hgt,hfb,hbz,h86,h31,gy2,gsh,gnt,gj8,gg4,gdl;5n2ih,gcw,get,ghb,glg,gpt,gv8,h08,h5l,h9v,hdp,hg1,hh9,hgv,hf4,hc6,h7y,h3a,gxv,gss,gnm,gjk,gfw,gdv;5ycc4,gd5,gej,ghk,gl6,gq2,gux,h0i,h5b,ha6,hdh,hg9,hh3,hh0,hf2,hc6,h7z,h38,gxy,gso,gnq,gje,gg0,gdq;69m5t,gd0,gem,ghe,glb,gpw,gv3,h0d,h5k,h9y,hdt,hg1,hhf,hgs,hfc,hbz,h85,h32,gy1,gsj,gns,gjb,gg3,gdm;6kvzm,gcx,geq,ghb,gle,gpt,gv6,h0c,h5k,ha0,hdp,hg6,hh7,hh0,hf1,hc8,h7u,h3a,gxr,gss,gnj,gjj,gfv,gdw;6w5t5,gd7,gej,ghm,gl5,gq3,gux,h0j,h5c,ha6,hdk,hg8,hh7,hgy,hf6,hc3,h82,h33,gy0,gsj,gnt,gja,gg3,gdm;77fn2,gcx,geq,ghb,gld,gps,gv5,h08,h5l,h9v,hdt,hg0,hhg,hgu,hfc,hc3,h86,h36,gy0,gsn,gnq,gjd,gfz,gdp;7ipgu,gcz,gel,ghe,gl9,gpw,gv1,h0d,h5f,ha3,hdl,hga,hh6,hh4,hf3,hcb,h7y,h3d,gxu,gss,gnl,gjh,gfu,gdt;7tzai,gd3,geg,ghi,gl5,gq1,guy,h0h,h5e,ha3,hdo,hg5,hhb,hgw,hfb,hc2,h87,h33,gy4,gsk,gnv,gj9,gg5,gdk;8594j,gcu,geq,gh8,gld,gpq,gv5,h06,h5k,h9u,hdr,hg0,hhc,hgv,hf8,hc5,h82,h3b,gxy,gsu,gnp,gjk,gfz,gdv;8giy9,gd3,gej,ghg,gl4,gpx,guv,h0d,h5a,ha2,hdh,hga,hh3,hh3,hf3,hca,h80,h3b,gxz,gsr,gnq,gjh,gg1,gds;8rsrw,gd1,gek,ghf,gl6,gpv,guy,h0a,h5f,h9x,hdp,hg1,hhe,hgu,hfd,hc2,h88,h34,gy4,gsl,gnv,gjb,gg5,gdm;932ln,gcw,geq,gha,gld,gpr,gv5,h07,h5i,h9v,hdn,hg2,hh7,hgy,hf3,hc9,h7y,h3d,gxv,gsu,gnm,gjl,gfw,gdw;9ecf3,gd6,gej,ghk,gl5,gq1,guw,h0g,h59,ha3,hdh,hg6,hh3,hgy,hf3,hc6,h82,h37,gy2,gso,gnv,gje,gg4,gdp;9pm8w,gcy,gen,ghc,gla,gps,gv2,h07,h5i,h9u,hdq,hfy,hhe,hgs,hfb,hc2,h87,h36,gy3,gsp,gnu,gjf,gg4,gdp;a0w2m,gcx,gen,ghb,gl9,gps,gv1,h0a,h5f,h9z,hdl,hg7,hh6,hh1,hf2,hcb,h7w,h3d,gxu,gsu,gnm,gjl,gfw,gdw;ac5w0,gd5,geh,ghj,gl3,gq0,guv,h0g,h5b,ha3,hdl,hg6,hh9,hgx,hf8,hc3,h85,h34,gy2,gsl,gnu,gjb,gg6,gdm;anfpt,gcw,ger,gha,gld,gpp,gv4,h05,h5i,h9s,hdr,hfy,hhd,hgu,hf9,hc4,h85,h39,gxz,gss,gnq,gji,gg0,gdt;aypjf,gd2,gek,ghf,gl7,gpv,gux,h0c,h5a,ha0,hdh,hg8,hh4,hh3,hf3,hcc,h81,h3e,gxx,gsu,gno,gji,gfx,gdt;b9zcz,gd2,geh,ghf,gl5,gpw,gux,h0d,h5d,h9z,hdn,hg3,hhd,hgv,hfe,hc3,h8a,h35,gy7,gsm,gnw,gja,gg6,gdk;bl96w,gct,gep,gh7,glc,gpp,gv4,h06,h5j,h9v,hdp,hg1,hha,hgx,hf7,hc8,h82,h3d,gxy,gsw,gnp,gjl,gfy,gdv;bwj0k,gd3,geg,ghh,gl2,gpy,gut,h0e,h59,ha3,hdg,hg9,hh4,hh2,hf3,hc9,h83,h3b,gy2,gss,gnv,gji,gg3,gds;c7sug,gcz,gek,ghb,gl5,gpq,gux,h06,h5e,h9t,hdp,hg0,hhf,hgu,hff,hc4,h8b,h37,gy7,gsp,gny,gjf,gg6,gdp;cj2oc,gcx,gen,gh8,gl8,gpo,guz,h04,h5e,h9u,hdm,hg4,hh8,hh2,hf5,hcd,h81,h3g,gxx,gsx,gnn,gjm,gfx,gdx;cuchs,gd6,geg,ghj,gl2,gpy,gus,h0e,h57,ha1,hdh,hg6,hh6,hgz,hf7,hc7,h87,h39,gy6,gsp,gnx,gjd,gg6,gdp;d5mbr,gcx,gep,gha,glb,gpp,gv1,h04,h5f,h9q,hdo,hfw,hhb,hgs,hfb,hc4,h88,h3a,gy5,gsu,gnw,gjj,gg4,gdt;dgw5j,gd0,gem,ghc,gl6,gps,gux,h08,h5a,h9x,hdg,hg6,hh2,hh2,hf2,hcc,h81,h3g,gxz,gsy,gnq,gjn,gfz,gdx;ds5z4,gd4,gef,ghh,gl1,gpw,gut,h0c,h5a,h9z,hdk,hg4,hha,hgv,hfb,hc4,h89,h36,gy7,gsn,gnz,gjd,gg8,gdn;e3fsz,gcv,geq,gh7,glb,gpo,gv2,h03,h5i,h9s,hdp,hfy,hhb,hgv,hf8,hc6,h83,h3b,gy0,gsu,gnr,gjl,gg0,gdw;eepmh,gd4,gej,ghh,gl4,gpw,guu,h0c,h57,ha0,hdf,hg8,hh2,hh2,hf3,hcb,h81,h3d,gy0,gsu,gnt,gjj,gg2,gdt;epzg7,gd1,gej,ghd,gl4,gpt,guw,h07,h5b,h9u,hdn,hfz,hhd,hgv,hfe,hc4,h8d,h37,gy9,gso,gnz,gjd,gg7,gdm;f19a1,gcu,gen,gh7,gl9,gpn,gv1,h03,h5g,h9t,hdn,hg2,hh9,hh0,hf7,hcc,h82,h3h,gxz,gsx,gnp,gjm,gfx,gdw;fcj3i,gd3,gee,ghh,gl0,gpx,gur,h0e,h57,ha2,hdg,hg8,hh5,hh1,hf6,hca,h86,h3b,gy6,gsr,gnx,gjh,gg5,gdp;fnsxf,gcx,gel,gh9,gl6,gpo,gux,h03,h5d,h9r,hdn,hfx,hhe,hgs,hfe,hc4,h8a,h3a,gy8,gst,gnz,gjj,gg7,gds;fz2r7,gcy,gel,gh8,gl5,gpn,guv,h04,h59,h9u,hdh,hg4,hh5,hh3,hf5,hcf,h82,h3i,gy0,gsz,gnr,gjp,gfz,gdy;gackm,gd5,gee,ghg,gkz,gpu,guq,h09,h56,h9x,hdh,hg4,hh8,hgz,hfb,hc8,h8b,h3a,gy9,gsq,gnz,gje,gg8,gdo;glmef,gcv,geo,gh8,gl9,gpm,gv0,h01,h5f,h9o,hdo,hfv,hhb,hgu,hfa,hc7,h87,h3d,gy5,gsw,gnu,gjm,gg2,gdv;gww7y,gd2,gej,ghe,gl4,gpt,guu,h08,h57,h9x,hdd,hg5,hh2,hh1,hf3,hcc,h82,h3i,gy2,gsz,gnu,gjo,gg2,gdw;h861o,gd2,geg,ghd,gl0,gpt,gur,h07,h58,h9v,hdj,hg0,hha,hgv,hfe,hc4,h8d,h39,gyc,gsr,go2,gjf,gga,gdo;hjfvj,gcu,gen,gh5,gl8,gpk,guz,h00,h5e,h9r,hdn,hg0,hha,hgy,hf9,hca,h84,h3h,gy0,gsz,gnr,gjo,gg1,gdx;hupoz,gd4,geg,ghf,gl1,gpu,guq,h0b,h55,ha0,hde,hg8,hh4,hh2,hf6,hcb,h85,h3e,gy3,gsv,gnw,gji,gg5,gdt;i5zit,gd0,gel,ghb,gl4,gpp,guv,h02,h5b,h9p,hdm,hfw,hhd,hgt,hff,hc4,h8d,h3a,gyb,gss,go0,gji,gg8,gdq;ih9cn,gcw,geo,gh7,gl7,gpm,gux,h01,h5a,h9s,hdi,hg1,hh6,hh2,hf7,hcf,h84,h3l,gy1,gt1,gns,gjo,gfz,gdx;isj67,gd4,ged,ghf,gky,gpu,gup,h0a,h55,h9z,hdf,hg6,hh6,hh1,hfa,hcb,h8b,h3d,gya,gst,go1,gjg,gg7,gdo;j3t07,gcv,gel,gh6,gl6,gpm,guy,h01,h5e,h9p,hdn,hfx,hhc,hgt,hfd,hc6,h8b,h3d,gy8,gsx,gnz,gjl,gg6,gdu;jf2tz,gcz,gek,gh9,gl3,gpo,gut,h04,h57,h9v,hdf,hg5,hh3,hh2,hf4,hcf,h83,h3k,gy2,gt2,gnv,gjr,gg3,gdz;jqcnr,gd3,gee,ghd,gkx,gpq,gun,h06,h53,h9v,hdg,hg1,hha,hgy,hfe,hc8,h8e,h3c,gyd,gss,go4,gjh,ggb,gdp;k1mhn,gcv,gen,gh5,gl6,gpi,gux,gzx,h5c,h9m,hdm,hfx,hhc,hgw,hfc,hcb,h88,h3h,gy5,gsz,gnv,gjn,gg3,gdw;kcwb2,gd3,gei,ghd,gl1,gps,guq,h08,h53,h9x,hdc,hg5,hh2,hh3,hf4,hce,h85,h3i,gy6,gsy,gnx,gjn,gg4,gdv;ko64v,gd1,gei,ghc,gl2,gpp,gus,h03,h57,h9q,hdh,hfw,hh9,hgt,hfd,hc5,h8f,h3b,gyd,gsu,go5,gjj,ggb,gdr;kzfyp,gcv,gen,gh5,gl6,gpj,guw,gzz,h5a,h9o,hdj,hfy,hh7,hgy,hf7,hce,h85,h3l,gy3,gt2,gnu,gjr,gg1,gdz;laps3,gd4,ged,ghe,gkw,gpt,gum,h09,h52,h9y,hde,hg6,hh4,hh2,hf8,hcb,h89,h3f,gy8,gsv,go0,gjj,gg8,gdr;llzlt,gcy,gek,gh8,gl4,gpm,guu,h00,h5b,h9o,hdm,hfw,hhc,hgt,hfe,hc5,h8c,h3b,gya,gsv,go0,gjk,gg8,gds;lx9fe,gcy,gem,gh8,gl5,gpm,gut,h01,h57,h9s,hdf,hg2,hh4,hh2,hf6,hcf,h84,h3l,gy3,gt3,gnt,gjr,gg1,gdy;m8j8y,gd3,ged,ghd,gkw,gps,gul,h07,h52,h9u,hde,hg3,hh8,hgz,hfe,hcb,h8f,h3e,gye,gsv,go3,gjh,gga,gdo;mjt2u,gct,gem,gh3,gl5,gph,guv,gzx,h5c,h9m,hdm,hfx,hhc,hgw,hfe,hcb,h8c,h3h,gy9,gt0,gny,gjn,gg4,gdu;mv2we,gcz,geg,gh9,gkz,gpo,gup,h05,h54,h9v,hdd,hg6,hh3,hh4,hf5,hch,h86,h3m,gy6,gt3,gnx,gjq,gg5,gdx;n6cq8,gd2,gef,gha,gkx,gpn,gum,h02,h53,h9r,hdf,hfy,hha,hgv,hff,hc7,h8h,h3d,gyg,gsw,go7,gjl,gge,gdr;nhmk6,gcv,gen,gh2,gl4,gpf,gut,gzu,h58,h9k,hdj,hfw,hh9,hgy,hfb,hcf,h8a,h3m,gy7,gt4,gnw,gjs,gg4,gdz;nswdm,gd4,gee,ghc,gkx,gpp,gul,h04,h50,h9v,hda,hg5,hh2,hh4,hf8,hcg,h8a,h3k,gya,gt0,go0,gjn,gg7,gdv;o467g,gcz,gej,gh9,gl2,gpm,gur,h00,h56,h9n,hdi,hft,hha,hgs,hff,hc6,h8f,h3e,gye,gsx,go5,gjl,ggc,gdt;ofg18,gcw,gen,gh6,gl6,gpj,guu,gzy,h57,h9o,hdf,hfy,hh3,hh0,hf5,hcf,h86,h3n,gy5,gt7,gnx,gju,gg4,ge0;oqpuw,gd4,ged,ghd,gku,gpq,guk,h06,h50,h9u,hdc,hg3,hh4,hh0,hfa,hcc,h8d,h3h,gye,gsx,go5,gjm,ggb,gds;p1zot,gcw,gel,gh4,gl3,gph,gut,gzw,h5a,h9m,hdl,hfv,hhd,hgu,hff,hc8,h8d,h3f,gyb,gsy,go1,gjn,gg8,gdv;pd9id,gcz,gek,gh8,gl2,gpl,gur,h01,h54,h9t,hdd,hg4,hh3,hh4,hf6,hch,h85,h3m,gy4,gt3,gnw,gjr,gg4,gdz;pojc3,gd4,gef,ghd,gkw,gpp,gul,h03,h50,h9r,hdd,hfz,hh8,hgx,hfe,hca,h8g,h3f,gyg,gsv,go7,gjj,ggd,gdq;pzt5z,gcu,gen,gh3,gl5,gpf,guu,gzu,h58,h9k,hdj,hfv,hhb,hgx,hfd,hce,h8d,h3l,gya,gt3,gny,gjq,gg3,gdw;qb2zh,gd1,ged,gha,gkw,gpo,gum,h04,h50,h9v,hdb,hg6,hh3,hh5,hf7,hcj,h89,h3n,gya,gt3,go0,gjp,gg6,gdu;qmctc,gcy,gee,gh8,gkx,gpl,guo,h00,h55,h9o,hdh,hfx,hha,hgu,hfg,hc7,h8i,h3e,gyh,gsx,go8,gjl,gge,gdr;qxmn5,gcu,gel,gh2,gl3,gpe,gus,gzu,h56,h9l,hdh,hfx,hh7,hh0,hf9,hcg,h89,h3o,gy8,gt8,gny,gjw,gg4,ge2;r8wgp,gd4,geb,gha,gks,gpm,guh,h01,h4w,h9t,hd8,hg4,hh4,hh4,hfb,hcg,h8f,h3l,gye,gt1,go5,gjo,ggb,gdt;rk6ag,gcx,gei,gh5,gkz,gpg,gup,gzt,h55,h9j,hdi,hfu,hhc,hgv,hfh,hc9,h8i,h3h,gyg,gt0,go4,gjn,ggb,gdt;rvg3y,gcx,gel,gh5,gl2,gpi,gup,gzx,h53,h9o,hdc,hfz,hh3,hh2,hf6,hcj,h87,h3q,gy8,gt8,gny,gjv,gg4,ge1;s6pxm,gd4,gec,ghd,gkt,gpo,guh,h02,h4x,h9q,hd9,hfy,hh4,hgx,hfc,hcb,h8h,h3i,gyi,gt0,goa,gjn,ggg,gds;shzrh,gcv,gel,gh2,gl2,gpd,gur,gzs,h56,h9i,hdi,hfs,hha,hgv,hfe,hcb,h8f,h3l,gyd,gt4,go2,gjs,gg8,gdy;st9kx,gd0,geg,gh7,gkx,gpk,gul,gzz,h50,h9s,hda,hg4,hh2,hh4,hf7,hcj,h88,h3o,gy9,gt6,go0,gjs,gg7,gdz;t4jel,gd2,gef,gha,gkv,gpm,gul,h00,h50,h9o,hde,hfw,hh9,hgu,hff,hc9,h8h,h3f,gyi,gsx,go8,gjl,ggf,gds;tft8d,gcv,gen,gh3,gl4,gpf,gur,gzs,h57,h9i,hdg,hfv,hh8,hgx,hfc,hcf,h8c,h3o,gya,gt7,gnz,gju,gg5,ge0;tr31z,gd2,gec,gha,gku,gpm,gui,h01,h4x,h9s,hd8,hg4,hh2,hh5,hfa,hcj,h8e,h3o,gyf,gt4,go4,gjq,gg9,gdu;u2cvw,gcx,gef,gh5,gkx,gpi,gun,gzv,h55,h9l,hdh,hfv,hhc,hgv,hfi,hca,h8k,h3i,gyi,gt0,go8,gjn,ggc,gds;udmpp,gcu,gej,gh2,gl1,gpe,guq,gzu,h55,h9m,hdf,hfz,hh6,hh2,hf9,hcj,h89,h3r,gya,gt9,go0,gjx,gg5,ge3;uowjj,gd4,gea,gha,gkr,gpl,gue,h00,h4v,h9q,hd8,hg1,hh4,hh1,hfc,hcf,h8h,h3m,gyi,gt3,goa,gjq,ggf,gdv;v06di,gcw,gek,gh1,gkz,gpc,gun,gzp,h53,h9g,hdh,hfs,hhb,hgw,hfi,hcd,h8i,h3m,gyh,gt4,go5,gjr,ggb,gdw;vbg71,gcz,geh,gh5,gkx,gph,guk,gzw,h4z,h9n,hd9,hg1,hh2,hh5,hf8,hcm,h8b,h3s,gyb,gt9,go1,gjv,gg6,ge0;vmq0q,gd3,gec,ghb,gkt,gpm,gui,gzz,h4x,h9o,hd9,hfw,hh5,hgw,hfe,hcb,h8j,h3i,gyl,gt0,gob,gjo,ggg,gdt;vxzuk,gcv,gem,gh1,gl2,gpd,guq,gzq,h55,h9g,hdf,hfs,hh8,hgu,hfd,hcd,h8f,h3o,gye,gt8,go4,gjw,gg9,ge0;w99o4,gd1,ged,gh7,gks,gpj,guh,gzy,h4w,h9q,hd7,hg3,hh1,hh5,hf8,hck,h8c,h3q,gye,gt8,go5,gju,gga,gdy;wkjhv,gd0,gee,gh5,gku,gph,guj,gzv,h50,h9l,hde,hfv,hhb,hgv,hfh,hca,h8j,h3h,gyk,gsz,goa,gjn,ggf,gdt;wvtbf,gcv,gem,gh0,gl2,gpc,gup,gzr,h53,h9j,hde,hfx,hh6,hh0,hfb,hci,h8b,h3r,gya,gt9,go0,gjw,gg6,ge2;x734z,gd5,gec,gha,gkr,gpl,gue,gzz,h4s,h9p,hd5,hg1,hh2,hh2,hfb,hci,h8h,h3o,gyi,gt5,go8,gjr,ggd,gdw;xicyt,gcw,gei,gh2,gkx,gpe,gul,gzr,h51,h9f,hdg,hfr,hhb,hgv,hfj,hcc,h8m,h3m,gyk,gt4,go9,gjp,ggd,gdt;xtmsd,gcv,geh,gh1,gkx,gpe,gul,gzu,h50,h9l,hdb,hg0,hh3,hh4,hfa,hcm,h8c,h3u,gyc,gtc,go2,gjy,gg6,ge1;y4wm3,gd2,ge9,gh9,gkp,gpk,gue,gzz,h4u,h9p,hd8,hfy,hh4,hgy,hfe,hcd,h8j,h3l,gym,gt3,god,gjq,ggi,gdu;yg6fx,gcv,gek,gh0,gkz,gpa,gum,gzn,h53,h9d,hdg,hfr,hha,hgv,hfg,hcd,h8i,h3p,gyh,gt9,go7,gjw,ggc,ge0;yrg9j,gd0,gee,gh5,gks,gpf,guf,gzu,h4u,h9m,hd6,hg1,hh1,hh6,hfa,hcn,h8e,h3u,gyf,gtb,go4,gjx,gg9,ge2;z2q38,gd2,ged,gh7,gks,gph,guf,gzv,h4v,h9k,hda,hfv,hh8,hgw,hfi,hcc,h8n,h3j,gyn,gt2,goc,gjp,ggg,gdt;zdzwy,gcu,gem,gh0,gl1,gpb,gup,gzp,h53,h9f,hde,hfs,hh7,hgx,hfd,hch,h8f,h3s,gye,gtb,go4,gjz,gg8,ge2;zp9qp,gd3,gec,gh8,gkr,gpj,gud,gzx,h4s,h9o,hd4,hg0,hgz,hh3,hf9,hcj,h8g,h3s,gyi,gta,go9,gjw,gge,gdz;100jkl,gcz,gef,gh3,gku,gpe,gui,gzq,h4z,h9g,hde,hfr,hhb,hgu,hfj,hcc,h8m,h3l,gym,gt4,goc,gjr,ggg,gdu;10bte9,gcv,gej,ggz,gky,gpb,gul,gzq,h50,h9j,hdc,hfy,hh5,hh3,hfb,hcl,h8d,h3u,gyc,gtc,go2,gjz,gg7,ge3;10n37w,gd4,geb,gh9,gkp,gpk,gud,gzy,h4s,h9n,hd6,hg0,hh2,hh1,hfd,hcg,h8i,h3n,gyl,gt4,gob,gjr,ggg,gdv;10yd1p,gcx,gej,gh2,gky,gpb,gul,gzo,h51,h9d,hdf,hfq,hha,hgv,hfi,hce,h8l,h3p,gyk,gt8,go9,gju,ggc,gdx;119mvf,gcx,gef,gh1,gku,gpd,guh,gzs,h4v,h9l,hd7,hg0,hh2,hh6,hfb,hcp,h8e,h3y,gyf,gte,go5,gjy,gg8,ge1;11kwp7,gd0,ge9,gh5,gko,gph,gud,gzv,h4u,h9m,hd9,hfx,hh7,hgy,hfi,hce,h8o,h3m,gyp,gt4,goe,gjq,ggi,gdt;11w6j0,gcs,gej,ggx,gky,gp8,gum,gzm,h52,h9e,hdf,hfs,hh9,hgx,hff,hch,h8i,h3t,gyi,gtc,go7,gjz,ggc,ge2;127gcr,gd1,geb,gh5,gko,gpe,gub,gzs,h4p,h9l,hd3,hg0,hh1,hh4,hfb,hcn,h8g,h3v,gyj,gtd,goa,gjz,gge,ge2;12iq6h,gd1,ged,gh4,gkq,gpc,gud,gzo,h4t,h9f,hd9,hfr,hh9,hgw,hfk,hcf,h8p,h3n,gyq,gt5,gof,gjr,ggi,gdv;12u002,gcu,gek,ggy,gkx,gp8,guk,gzl,h4z,h9d,hda,hft,hh6,hh0,hfd,hcm,h8g,h3w,gyg,gtf,go6,gk0,gg9,ge3;1359tl,gd4,gea,gh8,gkp,gpi,gub,gzw,h4p,h9l,hd2,hfy,hgy,hh1,hfa,hci,h8i,h3s,gym,gt9,goe,gjv,ggh,gdz;13gjnc,gcx,gei,gh1,gkv,gpb,gui,gzo,h4x,h9c,hdc,hfo,hh8,hgt,hfh,hcc,h8n,h3o,gyo,gt8,gof,gjv,ggh,gdy;13rtgy,gcw,geh,ggz,gku,gp9,guh,gzo,h4w,h9h,hd7,hfx,hh3,hh3,hfa,hco,h8e,h3x,gyg,gtf,go6,gk2,gg9,ge5;1433aj,gd3,gea,gh7,gkm,gph,gua,gzu,h4r,h9l,hd6,hfy,hh5,hgz,hfg,hcf,h8m,h3n,gyn,gt5,goe,gjr,ggi,gdv;14ed46,gcv,gek,ggz,gky,gp8,gul,gzl,h50,h9c,hde,hfr,hha,hgw,hfh,hcg,h8k,h3r,gyk,gta,go8,gjx,ggc,ge1;14pmxv,gd0,gee,gh3,gks,gpd,gud,gzq,h4r,h9j,hd3,hfz,hh0,hh5,hfb,hcp,h8g,h3y,gyj,gtf,go8,gk0,ggb,ge2;150wro,gd0,geb,gh4,gkp,gpd,guc,gzr,h4s,h9g,hd8,hfu,hh7,hgy,hfk,hch,h8r,h3p,gyr,gt7,gog,gjr,ggi,gdt;15c6lh,gcr,geh,ggw,gkw,gp5,guk,gzl,h4z,h9d,hdd,hft,hh8,hh0,hfg,hcm,h8j,h3x,gyk,gtg,go8,gk1,gga,ge2;15ngf9,gd0,ge9,gh4,gkn,gpe,gua,gzt,h4o,h9l,hd3,hg0,hgz,hh4,hfb,hcm,h8j,h3v,gym,gte,goe,gjz,ggg,ge2;15yq95,gcz,gee,gh1,gkq,gp9,gud,gzl,h4u,h9b,hda,hfq,hh9,hgv,hfl,hce,h8q,h3q,gys,gt9,goh,gjv,ggk,gdy;16a02w,gcv,geh,ggx,gkt,gp5,guf,gzj,h4u,h9d,hd7,hfv,hh4,hh3,hfe,hcq,h8i,h40,gyj,gtj,go7,gk4,gga,ge5;16l9wk,gd4,ge8,gh7,gkl,gpf,gu8,gzs,h4n,h9j,hd3,hfx,hh1,hh1,hfe,hck,h8m,h3t,gyp,gta,gog,gjv,ggj,gdw;16wjqb,gcv,gei,ggz,gkw,gp8,gui,gzk,h4x,h9a,hdb,hfo,hh9,hgt,hfj,hcf,h8n,h3s,gyo,gtc,gof,gjy,ggh,ge0;177tk3,gcy,gef,gh1,gkr,gp9,gud,gzn,h4r,h9f,hd3,hfw,hgz,hh3,hfa,hcp,h8g,h40,gyj,gtj,goa,gk5,ggd,ge6;17j3dt,gd3,ge9,gh5,gkm,gpd,gu7,gzq,h4p,h9g,hd5,hfu,hh5,hgy,hfi,hcg,h8q,h3p,gys,gt8,goh,gju,ggl,gdv;17ud7g,gcu,gei,ggw,gkw,gp4,gui,gzi,h4y,h9a,hdd,hfq,hh9,hgx,hfi,hcj,h8l,h3u,gyl,gte,goa,gk0,ggd,ge2;185n11,gd1,gec,gh4,gko,gpd,gua,gzq,h4o,h9i,hd1,hfy,hgz,hh4,hfa,hco,h8h,h3x,gyk,gtf,goc,gk0,gge,ge3;18gwuo,gd1,gec,gh4,gkp,gpc,gub,gzn,h4r,h9d,hd7,hfp,hh8,hgv,hfk,hcg,h8r,h3q,gyt,gt9,goi,gju,ggk,gdv;18s6oe,gcs,geh,ggv,gku,gp4,guh,gzi,h4w,h9b,hd9,hfs,hh5,hh2,hff,hcp,h8l,h40,gyl,gtj,go9,gk4,gga,ge4;193gi1,gd1,ge7,gh3,gkk,gpd,gu7,gzr,h4n,h9k,hd3,hfz,hh0,hh4,hfd,hcm,h8m,h3v,gyq,gtd,gog,gjx,ggi,gdy;19eqbr,gcw,gee,ggy,gkr,gp6,gue,gzj,h4v,h9b,hdb,hfo,hhb,hgu,hfl,hcg,h8q,h3s,gyr,gtc,goh,gjy,ggk,ge0;19q05l,gcv,geg,ggw,gkq,gp4,guc,gzi,h4p,h9c,hd4,hfu,hh2,hh4,hfd,hcr,h8j,h42,gyl,gtl,gob,gk6,ggd,ge7;1a19z7,gd4,ge8,gh4,gkj,gpb,gu4,gzo,h4k,h9f,hd1,hfv,hh3,hh1,hfi,hcl,h8s,h3u,gyt,gtb,goj,gjv,ggl,gdw;1acjsu,gcu,geh,ggw,gku,gp3,gug,gzg,h4v,h98,hda,hfo,hh8,hgx,hfj,hck,h8q,h3w,gyq,gtg,goe,gk1,ggf,ge2;1antmj,gcz,gec,gh1,gkp,gp9,gua,gzn,h4n,h9f,hd0,hfw,hgx,hh4,hfa,hcp,h8i,h41,gyn,gtk,god,gk5,ggf,ge6;1az3g8,gd2,gea,gh4,gkl,gpb,gu8,gzn,h4o,h9c,hd4,hfr,hh4,hgw,hfj,hcg,h8s,h3s,gyw,gtb,gom,gjx,ggn,gdx;1bada3,gcs,gei,ggt,gkt,gp1,gue,gzf,h4v,h98,hd9,hfq,hh7,hh0,hfg,hco,h8m,h40,gyn,gtk,goc,gk4,gge,ge6;1bln3p,gd2,ge9,gh2,gkk,gpb,gu5,gzp,h4k,h9j,hd0,hfz,hh0,hh4,hfd,hco,h8l,h3x,gyo,gtg,goe,gk1,ggh,ge2;1bwwxd,gcz,gee,gh1,gkp,gp8,gub,gzk,h4r,h9a,hd8,hfp,hh9,hgv,hfm,hcg,h8s,h3s,gyu,gtb,goj,gjw,ggl,gdz;1c86r9,gcv,geh,ggv,gks,gp3,gud,gzg,h4q,h9a,hd4,hfs,hh2,hh3,hff,hcr,h8l,h44,gyn,gtm,goc,gk6,ggd,ge7;1cjgkz,gd3,ge6,gh4,gki,gpb,gu4,gzo,h4j,h9h,hcz,hfw,hh2,hh3,hfh,hcn,h8r,h3x,gyv,gte,goj,gjy,ggk,gdx;1cuqes,gcu,gee,ggv,gkq,gp3,gud,gzg,h4u,h98,hda,hfo,hha,hgw,hfm,hcj,h8s,h3w,gyu,gtg,goi,gk1,ggi,ge1;1d608n,gcw,gec,ggx,gko,gp5,gu8,gzj,h4n,h9d,hd1,hfv,hgz,hh4,hfb,hcs,h8j,h43,gyn,gtn,god,gk8,ggg,ge8;1dha2b,gd4,ge8,gh3,gki,gpa,gu3,gzk,h4k,h9c,hd0,hfs,hh3,hgy,hfk,hcj,h8u,h3u,gyx,gtd,gon,gjx,ggp,gdy;1dsjw2,gct,gei,ggt,gkr,gp0,guc,gzc,h4s,h94,hd8,hfn,hh7,hgy,hfk,hco,h8q,h41,gyr,gtk,gof,gk5,ggf,ge5;1e3tpm,gd1,gea,gh1,gkl,gp8,gu5,gzm,h4j,h9f,hcy,hfw,hgy,hh4,hfc,hcq,h8l,h42,gyp,gtk,gof,gk4,ggh,ge4;1ef3j7,gd0,geb,gh2,gkm,gp9,gu8,gzk,h4o,h9a,hd4,hfo,hh6,hgu,hfk,hch,h8t,h3t,gyx,gtd,gom,gjz,ggo,gdy;1eqdd1,gcu,geh,ggt,gkr,gp0,guc,gzd,h4r,h96,hd5,hfp,hh3,hh0,hfe,hcq,h8m,h43,gyp,gto,goe,gk9,ggf,ge8;1f1n6m,gd3,ge7,gh2,gkh,gp9,gu1,gzn,h4h,h9f,hcy,hfw,hh0,hh4,hff,hco,h8p,h3z,gys,gth,goj,gk0,ggk,ge1;1fcx06,gcw,ged,ggx,gko,gp3,gua,gzf,h4r,h97,hd9,hfn,hha,hgw,hfn,hci,h8u,h3v,gyv,gte,goj,gjz,ggl,gdz;1fo6tu,gcv,gef,ggw,gkq,gp3,gu9,gzg,h4o,h99,hd2,hfs,hh0,hh4,hfd,hcs,h8k,h45,gyn,gto,god,gk8,gge,ge8;1fzgnf,gd4,ge7,gh3,gki,gp9,gu2,gzm,h4h,h9d,hcy,hft,hh1,hh1,hfi,hcn,h8u,h3y,gyx,gtg,gon,gjy,ggn,gdx;1gaqh8,gcr,gef,ggs,gkp,goz,gub,gzc,h4s,h94,hd9,hfn,hh9,hgx,hfn,hcn,h8u,h41,gyv,gtl,goj,gk4,ggi,ge3;1gm0b0,gcw,gea,ggw,gkj,gp5,gu4,gzj,h4k,h9e,hcz,hfw,hgz,hh6,hfd,hcs,h8m,h45,gyr,gtn,goh,gk8,ggh,ge6;1gxa4p,gd1,ge7,gh1,gkh,gp7,gu2,gzj,h4k,h9b,hd2,hfq,hh5,hgy,hfm,hcj,h8v,h3v,gz0,gtf,gop,gk0,ggr,ge0;1h8jyo,gcu,geg,ggs,gkp,gow,gu9,gz9,h4o,h93,hd5,hfm,hh6,hgz,hfj,hcr,h8q,h45,gyt,gtp,goh,gk9,ggi,ge9;1hjtsc,gd3,ge8,gh1,gkh,gp6,gu0,gzi,h4f,h9b,hcv,hfv,hgy,hh6,hff,hcs,h8q,h44,gyu,gtm,goj,gk4,ggk,ge3;1hv3lz,gcz,geb,ggz,gkl,gp5,gu6,gzf,h4n,h96,hd4,hfm,hh8,hgv,hfn,hcj,h8x,h3w,gz0,gtg,goo,gk1,ggo,ge0;1i6dfv,gcu,geg,ggu,gkq,gp1,gua,gzd,h4n,h96,hd1,hfo,hh0,hh1,hfd,hcr,h8m,h46,gyq,gtr,gog,gkb,ggh,gea;1ihn9j,gd4,ge7,gh3,gkg,gp8,gu1,gzk,h4g,h9c,hcw,hft,hgy,hh1,hfg,hcn,h8s,h3z,gyy,gti,goo,gk2,ggp,ge1;1isx3a,gcv,gee,ggt,gko,goz,gu8,gzc,h4p,h94,hd7,hfm,hh9,hgw,hfn,hcl,h8u,h3z,gyx,gtj,gol,gk4,ggl,ge3;1j46x0,gcw,gec,ggw,gkl,gp2,gu6,gzf,h4l,h9a,hd0,hfu,hh0,hh5,hfd,hct,h8l,h46,gyo,gto,gof,gk8,ggg,ge8;1jfgqh,gd3,ge8,gh2,gkh,gp9,gu1,gzk,h4i,h9a,hd0,hfr,hh3,hgz,hfl,hcl,h8w,h3w,gyz,gtf,gop,gjz,ggp,gdy;1jqqkd,gct,geg,ggr,gkp,gox,gua,gz8,h4p,h92,hd5,hfl,hh7,hgy,hfm,hcp,h8u,h45,gyv,gtp,goj,gk7,ggi,ge5;1k20e2,gcy,ge8,ggx,gkg,gp4,gu1,gzh,h4g,h9b,hcw,hfw,hgy,hh7,hff,hcv,h8q,h47,gyu,gto,gok,gk6,ggj,ge3;1kda7o,gcx,ge7,ggx,gkh,gp3,gu2,gzg,h4k,h98,hd3,hfp,hh7,hgx,hfp,hck,h8z,h3y,gz2,gti,goq,gk1,ggq,gdz;1kok1l,gcr,gee,ggq,gkn,gow,gu7,gz8,h4m,h93,hd3,hfn,hh3,hh1,hfh,hcs,h8p,h47,gyt,gts,goi,gkd,ggi,geb;1kztv3,gd3,ge7,gh0,gke,gp4,gtx,gzg,h4b,h9a,hcu,hft,hgy,hh4,hfg,hcs,h8t,h44,gyz,gtn,goo,gk5,ggo,ge3;1lb3or,gcw,gec,ggu,gkk,goy,gu4,gz9,h4k,h91,hd3,hfk,hh8,hgw,hfp,hcn,h8z,h41,gz2,gtl,gop,gk4,ggo,ge2;1lmdig,gcu,ged,ggt,gkm,goy,gu5,gzb,h4j,h96,hcy,hfq,hgz,hh3,hfe,hcu,h8o,h49,gys,gts,goi,gkc,ggi,gea;1lxnbx,gd3,ge6,gh2,gkf,gp7,gtz,gzi,h4f,h99,hcw,hfq,hh0,hgz,hfi,hcn,h8v,h40,gz1,gtk,gor,gk4,ggs,ge1;1m8x5u,gcu,gef,ggr,gkm,gow,gu6,gz7,h4m,h90,hd4,hfj,hh7,hgv,hfm,hcn,h8w,h44,gyz,gtp,gon,gk9,ggn,ge7;1mk6zj,gcz,gea,ggv,gkh,gp1,gu0,gzd,h4f,h99,hcv,hft,hgy,hh7,hfe,hcv,h8p,h48,gyt,gtr,goj,gka,ggj,ge8;1mvgt2,gd1,ge8,ggz,gkg,gp4,gtz,gzg,h4g,h98,hd0,hfo,hh5,hgz,hfn,hcm,h8y,h3z,gz2,gth,gor,gk1,ggr,ge0;1n6qmy,gct,geg,ggr,gkp,gow,gu8,gz7,h4m,h91,hd2,hfl,hh4,hgy,hfj,hcr,h8t,h46,gyv,gts,goj,gkb,ggj,gea;1ni0gl,gd2,ge8,ggz,gkg,gp4,gtz,gzg,h4c,h9a,hcs,hft,hgx,hh5,hff,hcv,h8s,h48,gyy,gtq,gon,gk7,ggm,ge4;1ntaae,gcx,ge8,ggv,gkh,goz,gu3,gzb,h4k,h93,hd3,hfm,hh7,hgx,hfq,hcn,h91,h41,gz5,gtl,gos,gk4,ggq,ge0;1o4k4d,gcs,gec,ggq,gkk,gov,gu5,gz9,h4l,h94,hd1,hfq,hh1,hh3,hfg,hcv,h8q,h49,gyu,gtu,goj,gke,ggj,gea;1ofty0,gd2,ge5,gh0,gkc,gp4,gtw,gzg,h4c,h9a,hcu,hft,hgz,hh3,hfi,hcr,h8v,h43,gz1,gtn,gor,gk6,ggs,ge3;1or3rx,gcw,ged,ggr,gkj,gou,gu3,gz4,h4j,h8y,hd2,hfj,hh7,hgx,hfp,hcp,h90,h44,gz3,gtp,goq,gk8,ggq,ge5;1p2dlo,gcw,gec,ggt,gkh,goy,gtz,gz9,h4e,h94,hcv,hfq,hgy,hh6,hfg,hcy,h8r,h4c,gyv,gtu,gok,gkd,ggi,ge9;1pdnf4,gd2,ge5,ggz,gke,gp3,gtx,gzf,h4d,h97,hcw,hfo,hh2,hgz,hfm,hco,h8z,h42,gz5,gtl,got,gk4,ggs,ge1;1pox8z,gct,gee,ggq,gkn,gou,gu6,gz5,h4l,h8y,hd1,hfi,hh4,hgw,hfj,hcq,h8u,h47,gyz,gtt,goo,gkd,ggn,gea;1q072l,gd0,ge8,ggx,gkf,gp0,gtx,gzc,h4b,h97,hcs,hfr,hgw,hh4,hfe,hcv,h8r,h4a,gyx,gtt,goo,gkc,ggm,ge8;1qbgw4,gcz,ge7,ggv,gke,goz,gty,gza,h4g,h93,hcz,hfm,hh6,hgx,hfq,hcn,h91,h41,gz5,gtk,gou,gk4,ggt,ge1;1qmqpu,gcs,gef,ggp,gkl,got,gu4,gz6,h4j,h91,hd1,hfm,hh3,hh0,hfj,hct,h8s,h49,gyv,gtt,gok,gkd,ggj,gea;1qy0j7,gd3,ge6,gh0,gkd,gp4,gtw,gzf,h4a,h98,hcs,hfs,hgx,hh4,hfh,hcu,h8v,h46,gz1,gtp,goq,gk7,ggp,ge4';
  const JIEQI_TABLE_BASE_JD = 2415020.5; // 1900-01-01 00:00
  let _jieqiTable = null;
  function _jieqiRow(year) {
    if (!_jieqiTable) {
      _jieqiTable = JIEQI_TABLE_RAW.split(';').map(seg => {
        const out = [];
        let acc = 0;
        seg.split(',').forEach((v, i) => {
          const n = parseInt(v, 36);
          acc = i === 0 ? n : acc + n;
          out.push(acc);
        });
        return out;
      });
    }
    return _jieqiTable[year - JIEQI_TABLE_START] || null;
  }

  function solarTermJD(year, termIndex) {
    // termIndex: 0=小寒, 1=大寒, ..., 23=冬至（皆為該西元年內的節氣）
    // 表內年份查精確表；表外才退回近似公式
    const row = _jieqiRow(year);
    if (row) return JIEQI_TABLE_BASE_JD + row[termIndex] / 1440;
    return _solarTermExact(year, termIndex);
  }

  // Precomputed solar term data using simplified astronomical algorithm
  function _solarTermExact(year, termIndex) {
    // Convert termIndex to angle: 小寒=285°, each term +15°
    const angles = [285,300,315,330,345,0,15,30,45,60,75,90,105,120,135,150,165,180,195,210,225,240,255,270];
    const targetAngle = angles[termIndex];

    // Approximate date using mean solar longitude
    // Spring equinox (angle=0) is around March 20
    // We work backwards from that
    const marchEquinox = _marchEquinoxJD(year);
    // Each degree ≈ 1.014 days (mean)
    let offset = targetAngle;
    if (offset > 270) offset -= 360;
    const approxJD = marchEquinox + offset * 365.25 / 360;

    return approxJD;
  }

  function _marchEquinoxJD(year) {
    // Approximate March equinox in JD
    // Using Meeus algorithm (simplified)
    const y = (year - 2000) / 1000;
    const jd = 2451623.80984 + 365242.37404 * y + 0.05169 * y*y
               - 0.00411 * y*y*y - 0.00057 * y*y*y*y;
    return jd;
  }

  function jdToDate(jd) {
    // Convert Julian Day to {year, month, day, hour, minute}
    jd += 1e-7; // 避免浮點誤差少算一分鐘（約 0.009 秒）
    const z = Math.floor(jd + 0.5);
    const f = jd + 0.5 - z;
    let a;
    if (z < 2299161) { a = z; }
    else {
      const alpha = Math.floor((z - 1867216.25) / 36524.25);
      a = z + 1 + alpha - Math.floor(alpha / 4);
    }
    const b = a + 1524;
    const c = Math.floor((b - 122.1) / 365.25);
    const d = Math.floor(365.25 * c);
    const e = Math.floor((b - d) / 30.6001);

    const day = b - d - Math.floor(30.6001 * e);
    const month = e < 14 ? e - 1 : e - 13;
    const year = month > 2 ? c - 4716 : c - 4715;
    const hours = f * 24;
    const hour = Math.floor(hours);
    const minute = Math.floor((hours - hour) * 60);

    return { year, month, day, hour, minute };
  }

  function dateToJD(year, month, day, hour, minute) {
    hour = hour || 0;
    minute = minute || 0;
    let y = year, m = month;
    if (m <= 2) { y--; m += 12; }
    const a = Math.floor(y / 100);
    const b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 + (hour + minute/60) / 24;
  }

  /**
   * Get all 24 solar terms for a given year as Date objects
   * Returns array of {name, date: Date} sorted by date
   */
  function getSolarTerms(year) {
    const terms = [];
    // We need terms from roughly Dec prev year to Dec this year
    for (let ti = 0; ti < 24; ti++) {
      const jd = solarTermJD(year, ti);
      const d = jdToDate(jd);
      terms.push({
        name: SOLAR_TERMS[ti],
        index: ti,
        date: new Date(d.year, d.month - 1, d.day, d.hour, d.minute)
      });
    }
    return terms.sort((a, b) => a.date - b.date);
  }

  /**
   * Determine 立春 date for a year (start of Chinese astrological year)
   */
  function getLiChunDate(year) {
    const jd = solarTermJD(year, 2); // 立春 is index 2
    const d = jdToDate(jd);
    return new Date(d.year, d.month - 1, d.day, d.hour, d.minute);
  }

  /**
   * Get the 節 (jie) boundaries for Ba Zi month calculation
   * Returns array of {month: 1-12, date: Date} for the year
   * Month 1=寅月(立春-驚蟄), 2=卯月(驚蟄-清明), etc.
   */
  function getMonthBoundaries(year) {
    // 節 indices in SOLAR_TERMS that start each month
    // Month 1(寅): 立春(2), Month 2(卯): 驚蟄(4), Month 3(辰): 清明(6)
    // Month 4(巳): 立夏(8), Month 5(午): 芒種(10), Month 6(未): 小暑(12)
    // Month 7(申): 立秋(14), Month 8(酉): 白露(16), Month 9(戌): 寒露(18)
    // Month 10(亥): 立冬(20), Month 11(子): 大雪(22), Month 12(丑): 小寒(0)
    const jieIndices = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0];
    const boundaries = [];

    for (let i = 0; i < 12; i++) {
      const ti = jieIndices[i];
      const y = ti === 0 ? year + 1 : year; // 小寒 belongs to next year
      const jd = solarTermJD(y, ti);
      const d = jdToDate(jd);
      boundaries.push({
        month: i + 1, // 1=寅, 2=卯, etc.
        date: new Date(d.year, d.month - 1, d.day, d.hour, d.minute),
        termName: SOLAR_TERMS[ti]
      });
    }

    return boundaries;
  }

  /**
   * Calculate Year Pillar (年柱)
   * Based on 立春 as year boundary
   */
  function yearPillar(year, month, day, hour) {
    const dt = new Date(year, month - 1, day, hour || 0);
    const lichun = getLiChunDate(year);
    let y = year;
    if (dt < lichun) y--;
    // 甲子年 = 1984, 1924, etc. year % 60
    const idx = ((y - 4) % 60 + 60) % 60;
    return { ganIdx: idx % 10, zhiIdx: idx % 12, text: JIA_ZI_60[idx] };
  }

  /**
   * Calculate Month Pillar (月柱)
   * Based on 節氣 boundaries
   */
  function monthPillar(year, month, day, hour, yearGanIdx) {
    const dt = new Date(year, month - 1, day, hour || 0);

    // Determine which Chinese month we're in
    // Need to check current year and possibly previous year boundaries
    const currentBounds = getMonthBoundaries(year);
    const prevBounds = getMonthBoundaries(year - 1);

    let chineseMonth = 12; // Default to month 12 (丑月)
    let boundaryYear = year - 1;

    // Check from month 1 (立春) onwards for current year
    for (let i = 11; i >= 0; i--) {
      if (dt >= currentBounds[i].date) {
        chineseMonth = i + 1;
        boundaryYear = year;
        break;
      }
    }
    // If before 立春 of this year, check last year's boundaries
    if (dt < currentBounds[0].date) {
      for (let i = 11; i >= 0; i--) {
        if (dt >= prevBounds[i].date) {
          chineseMonth = i + 1;
          boundaryYear = year - 1;
          break;
        }
      }
    }

    // Month pillar calculation
    // 月柱地支: month 1=寅(2), month 2=卯(3), ..., month 12=丑(1)
    const zhiIdx = (chineseMonth + 1) % 12;

    // 月柱天干: depends on year stem
    // 甲己年起丙寅, 乙庚年起戊寅, 丙辛年起庚寅, 丁壬年起壬寅, 戊癸年起甲寅
    const yearGanGroup = yearGanIdx % 5;
    const monthGanStart = [2, 4, 6, 8, 0][yearGanGroup]; // 丙=2,戊=4,庚=6,壬=8,甲=0
    const ganIdx = (monthGanStart + chineseMonth - 1) % 10;

    return { ganIdx, zhiIdx, text: TIAN_GAN[ganIdx] + DI_ZHI[zhiIdx], chineseMonth };
  }

  /**
   * Calculate Day Pillar (日柱)
   * Using the standard algorithm based on Julian Day count
   */
  function dayPillar(year, month, day) {
    // Reference: Jan 1, 1900 = 甲戌 day (index 10 in 60-cycle? Let's use known reference)
    // Jan 1, 1900 is JD 2415020.5
    // We know that JD 2415020 (Jan 0.5, 1900) corresponds to day 甲子 cycle position
    // Actually let's use: Jan 1, 1970 = 庚午 day? Let me use a known reference.
    // Reference: Jan 1, 2000 = 甲午 (index: 甲=0, 午=6 → 甲午 is at position 30 in 60-cycle? No.)
    // 六十甲子: 甲子(0),乙丑(1),...,甲午 = 甲(0)+午(6): need 10k+6=12k, so k=3, i=30. 甲午=index 30
    // Actually let me just compute from a known date.
    // Known: 2000-01-01 is 甲子日? No. Let me use Julian Day.
    // JD for a date, then (JD - reference_JD) mod 60

    const jd = Math.floor(dateToJD(year, month, day, 12, 0) + 0.5);
    // Reference: JD 2440000 = 1968-05-23 = known day pillar
    // Using: 2458849 (2020-01-01 JD approx) ≡ some known value
    // Let's use: JD 0 ≡ 甲子? No. Standard: (JD + 49) % 60 for 干支日
    // Actually: day sexagenary = (JD + 50) % 60 is a common formula (approximately)
    // Let me verify: 2000-01-01 JD=2451545, should be 甲子(0)? No.
    // Known: 2000-01-07 is 庚午. 庚=6,午=6. index=(6*6+6)? No, just: GanZhi index where 10n+6=12m+6, n=0,m=0? No.
    // GanZhi index: find i where i%10=6(庚) and i%12=6(午). i=6 works. Yes, 庚午=index 6.
    // JD of 2000-01-07 = 2451551
    // (2451551 + X) % 60 = 6, so X = (6 - 2451551%60 +60)%60
    // 2451551 % 60 = 2451551/60 = 40859*60 + 11, so 2451551%60 = 11
    // X = (6 - 11 + 60)%60 = 55
    // So: dayIdx = (JD + 55) % 60 ??? Let me verify with another date.
    // 2000-01-01 JD=2451545, dayIdx=(2451545+55)%60 = 2451600%60 = 0 → 甲子
    // So 2000-01-01 is 甲子日. Let me verify... Actually this is approximately correct for our purposes.

    const dayIdx = ((jd + 49) % 60 + 60) % 60;
    return { ganIdx: dayIdx % 10, zhiIdx: dayIdx % 12, text: JIA_ZI_60[dayIdx] };
  }

  /**
   * Calculate Hour Pillar (時柱)
   * 時辰: 23-1=子(0), 1-3=丑(1), 3-5=寅(2), ..., 21-23=亥(11)
   */
  function hourPillar(hour, dayGanIdx) {
    // Determine 時辰 (shichen)
    let zhiIdx;
    if (hour === 23 || hour === 0) zhiIdx = 0; // 子時
    else zhiIdx = Math.floor((hour + 1) / 2);

    // Hour stem: 甲己日起甲子, 乙庚日起丙子, etc.
    const dayGanGroup = dayGanIdx % 5;
    const hourGanStart = [0, 2, 4, 6, 8][dayGanGroup]; // 甲=0,丙=2,戊=4,庚=6,壬=8
    const ganIdx = (hourGanStart + zhiIdx) % 10;

    return { ganIdx, zhiIdx, text: TIAN_GAN[ganIdx] + DI_ZHI[zhiIdx] };
  }

  /**
   * Get 五行 for a 天干
   */
  function ganWuXing(ganIdx) {
    return GAN_WUXING[ganIdx];
  }

  /**
   * Get 五行 for a 地支
   */
  function zhiWuXing(zhiIdx) {
    return ZHI_WUXING[zhiIdx];
  }

  /**
   * Get 藏干 for a 地支
   */
  function zhiCangGan(zhiIdx) {
    return ZHI_CANG_GAN[zhiIdx];
  }

  /**
   * Count five elements from all 8 characters
   */
  function countWuXing(pillars) {
    const count = { '金':0, '木':0, '水':0, '火':0, '土':0 };
    for (const p of pillars) {
      count[GAN_WUXING[p.ganIdx]]++;
      count[ZHI_WUXING[p.zhiIdx]]++;
    }
    return count;
  }

  /**
   * Get element CSS class
   */
  function elementClass(wx) {
    const map = {'金':'e-metal','木':'e-wood','水':'e-water','火':'e-fire','土':'e-earth'};
    return map[wx] || '';
  }

  /**
   * 十神 calculation
   * Based on relationship between Day Master (日主) and other stems
   */
  function tenGod(dayGanIdx, otherGanIdx) {
    const dayWx = GAN_WUXING[dayGanIdx];
    const otherWx = GAN_WUXING[otherGanIdx];
    const dayYinYang = dayGanIdx % 2; // 0=陽, 1=陰
    const otherYinYang = otherGanIdx % 2;
    const same = dayYinYang === otherYinYang;

    // Five element relationships
    // 生我: parent, 我生: child, 克我: killer, 我克: wealth, 同我: sibling
    const rel = wxRelation(dayWx, otherWx);

    const gods = {
      'same':    same ? '比肩' : '劫財',
      'parent':  same ? '偏印' : '正印',
      'child':   same ? '食神' : '傷官',
      'wealth':  same ? '偏財' : '正財',
      'killer':  same ? '七殺' : '正官',
    };
    return gods[rel] || '比肩';
  }

  function wxRelation(dayWx, otherWx) {
    const order = ['木','火','土','金','水']; // 相生順序
    const di = order.indexOf(dayWx);
    const oi = order.indexOf(otherWx);
    if (di === oi) return 'same';
    if ((di + 1) % 5 === oi) return 'child'; // 我生
    if ((oi + 1) % 5 === di) return 'parent'; // 生我
    if ((di + 2) % 5 === oi) return 'wealth'; // 我克
    if ((oi + 2) % 5 === di) return 'killer'; // 克我
    return 'same';
  }

  /**
   * Get 十二時辰 name
   */
  function shiChenName(hour) {
    const names = ['子時(23-01)','丑時(01-03)','寅時(03-05)','卯時(05-07)',
                   '辰時(07-09)','巳時(09-11)','午時(11-13)','未時(13-15)',
                   '申時(15-17)','酉時(17-19)','戌時(19-21)','亥時(21-23)'];
    let idx;
    if (hour === 23 || hour === 0) idx = 0;
    else idx = Math.floor((hour + 1) / 2);
    return names[idx];
  }

  /**
   * 納音 (NaYin) - The 60 JiaZi NaYin
   */
  const NA_YIN = [
    '海中金','海中金','爐中火','爐中火','大林木','大林木','路旁土','路旁土','劍鋒金','劍鋒金',
    '山頭火','山頭火','澗下水','澗下水','城頭土','城頭土','白蠟金','白蠟金','楊柳木','楊柳木',
    '泉中水','泉中水','屋上土','屋上土','霹靂火','霹靂火','松柏木','松柏木','長流水','長流水',
    '砂石金','砂石金','山下火','山下火','平地木','平地木','壁上土','壁上土','金箔金','金箔金',
    '覆燈火','覆燈火','天河水','天河水','大驛土','大驛土','釵釧金','釵釧金','桑拓木','桑拓木',
    '大溪水','大溪水','沙中土','沙中土','天上火','天上火','石榴木','石榴木','大海水','大海水'
  ];

  function naYin(ganIdx, zhiIdx) {
    // Find the 60 JiaZi index
    // Solve: idx ≡ ganIdx (mod 10), idx ≡ zhiIdx (mod 12), 0 ≤ idx < 60
    for (let i = 0; i < 60; i++) {
      if (i % 10 === ganIdx && i % 12 === zhiIdx) return NA_YIN[i];
    }
    return '';
  }

  /**
   * Get Chinese zodiac from year
   */
  function zodiac(year) {
    return SHENG_XIAO[((year - 4) % 12 + 12) % 12];
  }

  /**
   * Determine 陽遁/陰遁 and 局數 for Qi Men Dun Jia
   * Based on the solar term the date falls in
   */
  function getQiMenJu(year, month, day, hour) {
    const dt = new Date(year, month - 1, day, hour || 0);
    const terms = getSolarTerms(year);
    // Also get prev year's last terms
    const prevTerms = getSolarTerms(year - 1);
    const allTerms = [...prevTerms, ...terms, ...getSolarTerms(year + 1)];
    allTerms.sort((a, b) => a.date - b.date);

    // Find which solar term period we're in
    let currentTerm = allTerms[0];
    for (let i = allTerms.length - 1; i >= 0; i--) {
      if (dt >= allTerms[i].date) {
        currentTerm = allTerms[i];
        break;
      }
    }

    // 陽遁: 冬至 to 夏至, 陰遁: 夏至 to 冬至
    // 冬至 index=23, 夏至 index=11
    const yangDun = [23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(currentTerm.index);
    // 冬至=23(陽1局上元), 小寒=0(陽2局), 大寒=1(陽3局), 立春=2(陽8局), etc.

    // Simplified: 局數 mapping for each solar term
    // Each solar term has 上元/中元/下元 (3 cycles of 5 days each ≈ 15 days)
    // For simplicity, we'll determine 上中下元 based on day offset within the term
    const termDay = Math.floor((dt - currentTerm.date) / (24*3600*1000));
    let yuan; // 0=上元, 1=中元, 2=下元
    if (termDay < 5) yuan = 0;
    else if (termDay < 10) yuan = 1;
    else yuan = 2;

    // 局數 lookup: [solar_term_index][yuan] → 局數
    // 陽遁局數
    const yangJu = {
      23: [1,7,4], // 冬至
      0:  [2,8,5], // 小寒
      1:  [3,9,6], // 大寒
      2:  [8,5,2], // 立春
      3:  [9,6,3], // 雨水
      4:  [1,7,4], // 驚蟄
      5:  [2,8,5], // 春分
      6:  [3,9,6], // 清明
      7:  [4,1,7], // 穀雨
      8:  [5,2,8], // 立夏
      9:  [6,3,9], // 小滿
      10: [7,4,1], // 芒種
      11: [9,3,6], // 夏至 → actually 陰遁 starts
    };
    const yinJu = {
      11: [9,3,6], // 夏至
      12: [8,2,5], // 小暑
      13: [7,1,4], // 大暑
      14: [2,5,8], // 立秋
      15: [1,4,7], // 處暑
      16: [9,3,6], // 白露
      17: [8,2,5], // 秋分
      18: [7,1,4], // 寒露
      19: [6,9,3], // 霜降
      20: [5,8,2], // 立冬
      21: [4,7,1], // 小雪
      22: [3,6,9], // 大雪
    };

    let juShu;
    if (yangDun && yangJu[currentTerm.index]) {
      juShu = yangJu[currentTerm.index][yuan];
    } else if (!yangDun && yinJu[currentTerm.index]) {
      juShu = yinJu[currentTerm.index][yuan];
    } else {
      juShu = 1; // fallback
    }

    return {
      yangDun,
      juShu,
      yuan: ['上','中','下'][yuan] + '元',
      termName: currentTerm.name,
      termDate: currentTerm.date
    };
  }

  return {
    TIAN_GAN, DI_ZHI, SHENG_XIAO, GAN_WUXING, ZHI_WUXING, ZHI_CANG_GAN,
    JIA_ZI_60, SOLAR_TERMS, NA_YIN, WUXING_NAMES,
    yearPillar, monthPillar, dayPillar, hourPillar,
    ganWuXing, zhiWuXing, zhiCangGan, countWuXing, elementClass,
    tenGod, wxRelation, shiChenName, naYin, zodiac,
    getSolarTerms, getMonthBoundaries, getLiChunDate, getQiMenJu,
    dateToJD, jdToDate, solarTermJD
  };
})();
