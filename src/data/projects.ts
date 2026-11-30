import type { Project } from "@/types";

// Tambahkan liveUrl / repoUrl begitu tersedia (App Store, TestFlight, atau GitHub).
export const projects: Project[] = [
  {
    slug: "mount-clader",
    title: "Mount Clader",
    description:
      "Studi rekreasi situs korporat Montfort Group yang kemudian di-rebrand menjadi Calder Group. Hero-nya pegunungan salju 3D di antara awan yang bergerak saat di-scroll, dengan perpindahan bab tiga dimensi dalam satu engine three.js yang tetap hidup antarhalaman, smooth scroll Lenis, animasi GSAP, serta halaman divisi Trading, Capital, Maritime, dan Fort Energy.",
    tech: ["Next.js", "React", "TypeScript", "Three.js", "GSAP", "Lenis", "Tailwind CSS"],
    kind: "web",
    category: "Web — 3D Interaktif",
    liveUrl: "https://mount-clader.vercel.app/",
  },
  {
    slug: "deep-calder",
    title: "Deep Calder",
    description:
      "Situs untuk studio web imersif yang mengajak pengunjung menyelam ke laut dalam. Scroll membawa kamera turun 4.800 meter dari zona cahaya sampai ke dasar laut, dengan meteran kedalaman yang terus berjalan. Es kristal 3D-nya dirender sungguhan — membiaskan cahaya, bisa di-hover, diputar, dan diklik — lalu di dasar menunggu bangkai Titanic dan seekor megalodon. Tampilannya sinematik berkat bloom dan depth of field, dengan suara laut yang disintesis langsung lewat Web Audio API.",
    tech: ["Next.js", "React", "TypeScript", "Three.js", "GSAP", "Lenis", "Web Audio API"],
    kind: "web",
    category: "Web — 3D Interaktif",
    repoUrl: "https://github.com/BOBSAPOEI/DEEP-CALDER",
  },
  {
    slug: "mint-and-cream",
    title: "Mint & Cream",
    description:
      "Situs brand untuk Calders — cream liqueur rasa blueberry, mint, dan madu. Berandanya adalah film animasi bernarasi \u201cThe Honey Moon\u201d yang berjalan mengikuti scroll, lengkap dengan lima gerbang interaktif (tangkap, putar, aduk, tahan), musik dan efek suara yang disintesis langsung lewat Web Audio API, serta suara karakter dari Speech Synthesis. Halaman lain memakai gaya ilustrasi yang sama: cerita per bab, koleksi rasa dengan botol berputar, resep yang gelasnya terisi saat di-scroll, toko pre-order, jurnal, dan peta stockist. Semua ilustrasinya vektor orisinal yang digenerate dari kode.",
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Web Audio API"],
    kind: "web",
    category: "Web — Film Interaktif",
    liveUrl: "https://winecalders.vercel.app/",
  },
  {
    slug: "skkm-app",
    title: "SKKM App",
    description:
      "Aplikasi iOS untuk mengelola Satuan Kredit Kegiatan Mahasiswa. Ada fitur scan sertifikat pakai OCR, verifikasi dosen & blockchain, dashboard progres bergaya activity ring, sistem gamifikasi (medali, leaderboard, challenge), prediksi kelulusan, sampai Widget dan Live Activity di lock screen.",
    tech: ["Swift", "SwiftUI", "Core Data", "Supabase", "WidgetKit", "ActivityKit"],
    category: "iOS App",
    screenshot: "/images/projects/skkm-dashboard.png",
    video: "/videos/skkm-demo.mp4",
  },
  {
    slug: "calder",
    title: "Calder",
    description:
      "Landing page untuk studio desain & engineering fiktif, lengkap dengan hero efek liquid reveal, marquee klien, studi kasus, dan daftar layanan. Dibangun pakai HTML, CSS, JavaScript murni tanpa framework — fokusnya di animasi scroll yang halus.",
    tech: ["HTML", "CSS", "JavaScript"],
    kind: "web",
    category: "Web — Landing Page",
    screenshot: "/images/projects/calder-cover.jpg",
    liveUrl: "/showcase/calder",
  },
  {
    slug: "calders",
    title: "Calders",
    description:
      "Landing page lain untuk studio desain fiktif, kali ini dibangun ulang pakai Next.js — hero dengan hanging-mobile SVG yang goyang, marquee dua arah, filter studi kasus, accordion FAQ, dan form kontak dengan chip layanan & budget, semuanya jadi komponen React dengan scroll-reveal via IntersectionObserver.",
    tech: ["Next.js", "React", "TypeScript", "CSS"],
    kind: "web",
    category: "Web — Landing Page",
    liveUrl: "https://calders.vercel.app/",
  },
  {
    slug: "calder-jewels",
    title: "Calder Jewels",
    description:
      "Toko online untuk bengkel perhiasan handmade di Surabaya, lengkap dengan hero 3D cincin yang bisa diputar manual pakai kursor, penjelajahan produk per kategori (cincin, kalung, gelang, anting), kartu produk dengan harga & status stok, sampai testimonial asli dari chat WhatsApp pelanggan. Dibangun pakai Next.js dan Three.js untuk render 3D-nya, dengan desain yang tenang dan personal — sesuai brand bengkel kecil yang masih dikerjakan dua pengrajin tetap.",
    tech: ["Next.js", "Three.js", "React Three Fiber", "Tailwind CSS"],
    kind: "web",
    category: "Web — E-commerce 3D",
    liveUrl: "https://calder-jewels.vercel.app/",
  },
  {
    slug: "dukun",
    title: "Dukun",
    description:
      "Proyek kolaborasi bareng teman: konsep studio ritual online bergaya Gen Z, lengkap dengan karakter 3D yang dirender pakai shader depth-map custom supaya kepalanya terasa punya kedalaman waktu digeser. Kamera dolly-zoom mengikuti scroll sampai masuk ke telapak tangan karakter, tempat properti mistis (keris, jenglot, tarot, boneka santet) melayang berputar pelan — dan sekarang bisa ditarik langsung pakai kursor untuk diputar manual. Model GLTF-nya dikompresi Draco + KTX2 biar tetap ringan meski detail, semua diorkestrasi lewat GSAP ScrollTrigger dan Lenis untuk smooth-scroll.",
    tech: ["React", "Three.js", "React Three Fiber", "GSAP", "Draco", "KTX2", "Vite"],
    kind: "web",
    category: "Web — 3D Interaktif",
    screenshot: "/images/projects/dukun-cover.jpg",
    liveUrl: "/showcase/dukun/index.html",
  },
];
