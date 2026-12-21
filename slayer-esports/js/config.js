/* ============ SLAYER ESPORTS — CENTRAL CONFIG (edit freely) ============
   Image paths are relative to the site root. Leave a URL as "" until you have one. */
const SITE_CONFIG = {
  name: "Slayer Esports",
  images: {
    logo: "assets/images/slayer-logo.png",
    about: "assets/images/about-team.png",
    mountain: "assets/images/mountain-bg.png",
    footerBg: "assets/images/footer-background.png"
  },
  // Site-wide social links. discord = your invitation URL.
  social: { instagram: "https://www.instagram.com/slayer.esports.gg?cplk=MWxuczN0bWQ5anR1bQ==", youtube: "https://youtube.com/@slayeresports-t1?si=AGt5pp40IfkfsiUV", discord: "https://discord.gg/pGJqSXsR3" },
  // Demonstration numbers — edit to your real values.
  stats: [
    { icon: "fa-trophy", value: "60", label: "Tournaments" },
    { icon: "fa-shield-halved", value: "40", label: "Championships" },
    { icon: "fa-layer-group", value: "31.1 K", label: "Prize pool won" },
    { icon: "fa-bullseye", value: "67%", label: "Win rate" },
    { icon: "fa-user-group", value: "12K+", label: "Followers" }
  ],
  players: [
    { id: "sultan", name: "Sultan S1", role: "Sniper + IGL",
      img: "assets/images/sniper.jpeg",
      profileImg: "assets/images/yuvi.png",
      page: "players/slayerxsultan.html",
      uid: "224982834",
      realName: "Yuvaraj Chauhan",
      quote: "LEADER HIMSELF",
      city: "Ahemdabad",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/sultan_s1_ffx?dlrf=OXhwc2F3bWprb2R6",
        youtube: "https://youtube.com/@yuvi.0101-t1?si=Cl8hiDHhnNJjVlrE"
      },
      stats: [["Matches", "244"], ["K/D", "8.06"], ["Win rate", "42.21%"]] },

    { id: "draken", name: "Draken s1", role: "Bomber + IGL",
      img: "assets/images/bomber.jpeg",
      profileImg: "assets/images/draken.png",
      page: "players/slayerxdraken.html",
      uid: "2930816376",
      realName: "Darji Nihal",
      quote: "My impact begins before the blast.",
      city: "Arvali",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "162"], ["K/D", "6.56"], ["Win rate", "42.59%"]] },

    { id: "paradox", name: "PARADOX S1 ", role: "Primary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/paradox.jpeg",
      page: "players/slayerxparadox.html",
      uid: "2455215090",
      realName: "Patel Vidit",
      quote: "Born to rush, trained to destroy, built to dominate.",
      city: "Mehsana",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "237"], ["K/D", "4.90"], ["Win rate", "26.16%"]] },

    { id: "yoriichi", name: "Yoriichi★ S1", role: "Secondary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/yoriichi.jpeg",
      page: "players/slayerxyoriichi.html",
      uid: "2054919611",
      realName: "Hitansh Bhati",
      quote: "My first move creates pressure; my next move secures victory.",
      city: "Bardoli",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "834"], ["K/D", "3.86"], ["Win rate", "20.09%"]] },

    { id: "novis", name: "Novis s1", role: "SUPPORTER",
      img: "assets/images/supporter.jpeg",
      profileImg: "assets/images/novis.jpeg",
      page: "players/slayerxnovis.html",
      uid: "787998458",
      realName: "Vansh Kashyap",
      quote: "",
      city: "Agra",
      state: "Uttar Pradesh",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "537"], ["K/D", "3.08"], ["Win rate", "25.88%"]] },
    
    { id: "havoc", name: "Havoc s1", role: "Secondary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/havoc.jpeg",
      page: "players/slayerxhavoc.html",
      uid: "1441634019",
      realName: "Pstel Neel N",
      quote: "He breaks their defense; I break their confidence.",
      city: "Nadiad",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "297"], ["K/D", "5.57"], ["Win rate", "35.02%"]] },
    
      { id: "insane", name: "INSANE S1", role: "Bomber + IGL",
      img: "assets/images/Bomber.jpeg",
      profileImg: "assets/images/insane.jpeg",
      page: "players/slayerxinsane.html",
      uid: "1055110431",
      realName: "Patel Rudra Prakashbhai",
      quote: "",
      city: "Barodali",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "183"], ["K/D", "3.96"], ["Win rate", "22.40%"]] },

    { id: "wanted", name: "WANTED S1", role: "Secondary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/wanted.jpeg",
      page: "players/slayerxwanted.html",
      uid: "7525108449",
      realName: "Arjun Rathod",
      quote: "",
      city: "Vijayapur",
      state: "Karnataka",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "288"], ["K/D", "4.23"], ["Win rate", "22.92%"]] },

    { id: "balak", name: "Balak S1", role: "Primary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/balak.jpeg",
      page: "players/slayerxbalak.html",
      uid: "2431915475",
      realName: "Rahul Raj",
      quote: "",
      city: "Patna",
      state: "Bihar",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "157"], ["K/D", "4.44"], ["Win rate", "14.65%"]] },

    { id: "pirate", name: "Pirate S1", role: "Primary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/pirate.jpeg",
      page: "players/slayerxpirate.html",
      uid: "",
      realName: "Shahid magray",
      quote: "",
      city: "Jammu and Kashmir",
      state: "Ramban",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", "157"], ["K/D", "4.44"], ["Win rate", "14.65%"]] },

    { id: "marco", name: "Marco S1", role: "Assaulter",
      img: "assets/images/assaultar.jpeg",
      profileImg: "assets/images/marco.jpeg",
      page: "players/slayerxmarco.html",
      uid: "2063297897",
      realName: "Vipul Shah",
      quote: "",
      city: "Arvali",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", ""], ["K/D", ""], ["Win rate", ""]] },

      { id: "major", name: "Major S1", role: "Assaulter",
      img: "assets/images/assaultar.jpeg",
      profileImg: "assets/images/major.jpeg",
      page: "players/slayerxmajor.html",
      uid: "2530896491",
      realName: "Dave Kavya",
      quote: "",
      city: "Ahemdabad",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", ""], ["K/D", ""], ["Win rate", ""]] },


    { id: "dev", name: "Dnaik S1", role: "Secondary Rusher",
      img: "assets/images/rusher.jpeg",
      profileImg: "assets/images/dev.jpeg",
      page: "players/slayerxdev.html",
      uid: "1670680482",
      realName: "Dev Naik",
      quote: "",
      city: "Surat",
      state: "Gujarat",
      social: {
        instagram: "https://www.instagram.com/player_username",
        youtube: "https://www.youtube.com/@player_channel"
      },
      stats: [["Matches", ""], ["K/D", ""], ["Win rate", ""]] }
  ].map(p => ({
    bio: "Player biography placeholder. Edit in js/config.js.",
    stats: [["Matches", "—"], ["K/D", "—"], ["Win rate", "—"]],
    social: { instagram: "", youtube: "" },
    ...p })),   // anything you add inside a player above (bio, stats, social) overrides these defaults
  // Demonstration content — NOT verified real results.
      achievements: [
    { id: "bhu-weekly", icon: "fa-medal",
      title: "Egale Achievements", sub: "WEEKLY", year: "", placement: "", desc: "",
      photos: [
        "assets/images/Eagle monthly scrim.jpeg",
        "assets/images/Eagle one day showdown.jpeg",
        "assets/images/Eagle one day showdown(1).jpeg",
        "assets/images/Eagle weekly scrim.jpeg",
        "assets/images/Eagle weekly showdown.jpeg",
        "assets/images/Eagle weekly showdown(1).jpeg",
        "assets/images/Eagle weekly showdown(2).jpeg",
        "assets/images/Eagle weekly showdown(3).jpeg"
      ] },

    { id: "bhu-monthly", icon: "fa-medal",
      title: "BHU Achievements", sub: "MONTHLY", year: "", placement: "", desc: "",
      photos: [
        "assets/images/BHU Weekly blast.jpeg",
        "assets/images/BHU Weekly showdown.jpeg"
      ] },

    { id: "legacy-cup-s2", icon: "fa-trophy",
      title: "20K LEGACY CUP S2", sub: "FIREGOD ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/20k legacy cup S2.jpeg",
        "assets/images/20k legacy cup S2(1).jpeg"
      ] },
    
    { id: "enma-scrim", icon: "fa-medal",
      title: "Enma Achievements", sub: "ENMA ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/Enma weekly showdown.jpeg"
      ] },

    { id: "festive-battles", icon: "fa-medal",
      title: "Festive Battles Achievements", sub: "WEEKLY", year: "", placement: "", desc: "",
      photos: [
        "assets/images/festive battles.jpeg",
        "assets/images/Festive battles.jpeg"
      ] },

    { id: "Infinity-Organizer-cup", icon: "fa-trophy",
      title: "Infinity Organizer Cup", sub: "FIREGOD ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/Infinity organizer cup.jpeg"
      ] },

    { id: "lion", icon: "fa-medal",
      title: "Lion achievements", sub: "Lion ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/Lion showdown.jpeg"
      ] },

    { id: "ngxod", icon: "fa-trophy",
      title: "NG X OD ULTIMATE ROYAL", sub: "NG X OD ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/NG X OD ULTIMATE ROYAL.jpeg",
        "assets/images/NG X OD ULTIMATE ROYAL(1).jpeg"
      ] },

    { id: "pn", icon: "fa-trophy",
      title: "PN ZONE Achievements", sub: "PN ZONE ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/PN ZONE showdown.jpeg"
      ] },

    { id: "nonchalant's", icon: "fa-trophy",
      title: "Nonchalant's Achievements", sub: "Nonchalant's ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/Nonchalant's show down.jpeg",
        "assets/images/Nonchalant monthly blast.jpeg"
      ] },

    { id: "nonstop", icon: "fa-trophy",
      title: "Nonstop Gaming Achievements", sub: "Nonstop Gaming", year: "", placement: "", desc: "",
      photos: [
        "assets/images/nonstop kick invitational.jpeg"
      ] },

    { id: "ror", icon: "fa-medal",
      title: "Rise of Ruthless Achievements", sub: "Rise of Ruthless ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/rise of ruthless.jpeg",
        "assets/images/rise of ruthless(1).jpeg",
        "assets/images/rise of ruthless(2).jpeg",
        "assets/images/rise of ruthless(3).jpeg",
        "assets/images/rise of ruthless(4).jpeg"
      ] },

    { id: "prog", icon: "fa-trophy",
      title: "Prodigy Achievements", sub: "PRODIGY ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/prog s1.jpeg"
      ] },

    { id: "soc", icon: "fa-trophy",
      title: "Surface official Cup", sub: "SOC ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/Surface official cup.jpeg"
      ] },

    { id: "tbx", icon: "fa-trophy",
      title: "TBX cup", sub: "TBX ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/TBX cup.jpeg",
        "assets/images/TBX cup(1).jpeg"
      ] },
    
    { id: "uc", icon: "fa-trophy",
      title: "UC Cup", sub: "UC ESPORTS", year: "", placement: "", desc: "",
      photos: [
        "assets/images/UC cup.jpeg"
      ] }
  ]
};
