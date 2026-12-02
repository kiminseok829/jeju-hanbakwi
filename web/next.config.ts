import type { NextConfig } from "next";

// my-jeju 의 화면은 자전거 일주 페이지(bike/)입니다. 웹(3000번)에 들어오면 그 페이지를 그대로 받아 보여 줍니다.
// 왜 복사하지 않고 받아 오나? bike/ 한 곳만 고치면 5500번과 3000번이 늘 같게 하려고요.
// AI 질문(/api/ask)·일정(/api/plan)도 bike 서버가 맡으니, AI 키는 지금처럼 bike 서버(api/.env)에만 있습니다.
//
// BIKE_URL: 자전거 페이지 주소. 비우면 내 PC(npm run dev)는 http://localhost:5500(python bike/server.py),
//           배포(Vercel)는 https://jeju-hanbakwi-bike.vercel.app 을 씁니다.
const BIKE_URL = (
  process.env.BIKE_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:5500" : "https://jeju-hanbakwi-bike.vercel.app")
).replace(/\/+$/, "");

// bike/ 의 파일은 맨 위 한 칸에만 있고(index.html, app.js, style.css …) 사진은 images/ 아래에 있습니다.
// 한 칸짜리 파일 이름만 넘기므로 Next 자신의 파일(/_next/…)과 겹치지 않습니다.
const BIKE_FILE = ":file([\\w.-]+\\.(?:html|js|css|json|ico|svg|png|jpg|jpeg|webp|gpx))";

const nextConfig: NextConfig = {
  // Tailwind CSS v4 를 Turbopack 에서 처리하는 설정 (create-next-app 이 만들어 준 그대로)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return {
      // beforeFiles: Next 의 페이지(src/app/page.tsx 등)보다 먼저 봅니다. 그래서 "/" 에서 자전거 페이지가 열립니다.
      beforeFiles: [
        { source: "/", destination: `${BIKE_URL}/index.html` },
        { source: `/${BIKE_FILE}`, destination: `${BIKE_URL}/:file` },
        { source: "/images/:path*", destination: `${BIKE_URL}/images/:path*` },
        { source: "/api/:path*", destination: `${BIKE_URL}/api/:path*` },
      ],
    };
  },
};

export default nextConfig;
