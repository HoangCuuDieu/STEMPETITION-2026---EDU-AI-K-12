import { useEffect, useRef, type SVGProps } from "react";
import {
  ArrowDown,
  ArrowRight,
  Atom,
  BookOpen,
  Box,
  Check,
  ClipboardCheck,
  GraduationCap,
  Heart,
  Layers,
  Lightbulb,
  MessageCircle,
  Search,
} from "lucide-react";
import type { AppTab } from "../types/assistant";
import "./introduction.css";
import laboratoryImage from "../assets/introduction/laboratory.png";
import assistantImage from "../assets/introduction/assistant.png";
import gradingImage from "../assets/introduction/grading.png";
import lessonPreview from "../assets/introduction/lesson-preview.png";
import projectilePreview from "../assets/introduction/projectile-preview.png";
import feedbackPreview from "../assets/introduction/feedback-preview.png";

function NewtonCradle({
  size = 25,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3 21V3h17v18M1 21h22M6 3v11M10 3v11M14 3v11" />
      <circle cx="6" cy="16" r="2" />
      <circle cx="10" cy="16" r="2" />
      <circle cx="14" cy="16" r="2" />
      <g transform="rotate(-30 18 3)">
        <path d="M18 3v11" />
        <circle cx="18" cy="16" r="2" />
      </g>
    </svg>
  );
}

const features = [
  {
    tab: "assistant",
    title: "Trợ lý AI",
    text: "Đặt câu hỏi và nhận hướng dẫn theo từng bước.",
    icon: MessageCircle,
    tone: "violet",
  },
  {
    tab: "lab",
    title: "Phòng thí nghiệm",
    text: "Tương tác với hình học 3D, Vật lý và Hóa học.",
    icon: Box,
    tone: "blue",
  },
  {
    tab: "grading",
    title: "Chấm bài",
    text: "Xem nhận xét, tiêu chí và phần cần bổ sung.",
    icon: ClipboardCheck,
    tone: "orange",
  },
  {
    tab: "knowledge",
    title: "Kho kiến thức",
    text: "Học theo môn, lớp và ví dụ có lời giải.",
    icon: BookOpen,
    tone: "teal",
  },
  {
    tab: "curiosity",
    title: "Câu hỏi lý thú",
    text: "Lật thẻ để khám phá lời giải cho 100 câu hỏi vì sao.",
    icon: Lightbulb,
    tone: "orange",
  },
  {
    tab: "progress",
    title: "Động viên khích lệ",
    text: "Giữ tinh thần tích cực trên hành trình học tập.",
    icon: Heart,
    tone: "rose",
  },
] satisfies {
  tab: AppTab;
  title: string;
  text: string;
  icon: typeof Box;
  tone: string;
}[];

function ScreenshotFrame({
  title,
  image,
  large = false,
  overlap = false,
}: {
  title: string;
  image: string;
  large?: boolean;
  overlap?: boolean;
}) {
  return (
    <div
      className={
        "intro-frame " +
        (large ? "intro-frame-large" : "") +
        (overlap ? " intro-frame-overlap" : "")
      }
    >
      <div className="intro-frame-title">
        <span>{title}</span>
        <span className="intro-window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="intro-screenshot">
        <img
          src={image}
          alt={"Giao diện " + title + " của EduMind STUDY"}
          decoding="async"
          width={large ? 911 : 1575}
          height={large ? 812 : 857}
        />
      </div>
    </div>
  );
}

export function Introduction({
  onNavigate,
}: {
  onNavigate: (tab: AppTab) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const elements =
      root.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    if (
      !elements ||
      !window.IntersectionObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("intro-awaiting");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 },
    );
    elements.forEach((element) => {
      element.classList.add("intro-awaiting");
      observer.observe(element);
    });
    return () => {
      observer.disconnect();
      elements.forEach((element) => element.classList.remove("intro-awaiting"));
    };
  }, []);
  return (
    <div className="introduction" ref={root}>
      <section className="intro-hero">
        <div className="intro-container intro-hero-inner">
          <div className="intro-hero-grid">
            <div className="intro-copy">
              <p className="intro-welcome">Chào mừng đến với EduMind STUDY</p>
              <h1>
                Hiểu kiến thức
                <br />
                <span>Khám phá trực quan</span>
                <br />
                Tự tin học tập
              </h1>
              <p className="intro-description">
                Trợ lý AI, mô phỏng tương tác và kho kiến thức trong một không
                gian học tập dành cho học sinh lớp 1–12.
              </p>
              <div className="intro-actions">
                <button
                  className="intro-primary"
                  onClick={() => onNavigate("assistant")}
                >
                  Bắt đầu học với Trợ lý <ArrowRight size={18} />
                </button>
                <a className="intro-secondary" href="#intro-features">
                  Khám phá tính năng <ArrowDown size={18} />
                </a>
              </div>
            </div>
            <div
              className="intro-screens"
              aria-label="Khu vực ảnh giới thiệu các tính năng"
            >
              <svg
                className="intro-wave"
                viewBox="0 0 900 100"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="intro-wave-color" gradientUnits="userSpaceOnUse" x1="0" x2="900">
                    <stop stopColor="#9763e9" stopOpacity=".54" />
                    <stop offset=".28" stopColor="#a89bf0" stopOpacity=".48" />
                    <stop offset=".68" stopColor="#92bef8" stopOpacity=".32" />
                    <stop offset="1" stopColor="#5ed5ef" stopOpacity=".39" />
                  </linearGradient>
                  <mask id="intro-wave-fold" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="100">
                    <rect width="900" height="100" fill="white"/>
                    <path d="M575 94 C688 97 812 58 900 8 L900 25 C813 71 693 99 575 94Z" fill="black"/>
                  </mask>
                </defs>
                <path
                  d="M0 67 C79 63 151 9 241 9 C367 9 456 78 574 78 C688 78 806 37 900 0 L900 51 C801 89 685 100 576 97 C448 94 356 30 241 27 C148 24 82 69 0 73Z"
                  mask="url(#intro-wave-fold)"
                  fill="url(#intro-wave-color)"
                />
              </svg>
              <ScreenshotFrame
                title="Phòng thí nghiệm"
                image={laboratoryImage}
                large
              />
              <ScreenshotFrame title="Trợ lý AI" image={assistantImage} />
              <ScreenshotFrame title="Chấm bài" image={gradingImage} overlap />
              <div className="intro-molecule" aria-hidden="true">
                <i />
                <i />
                <i />
                <b />
                <b />
                <b />
              </div>
            </div>
          </div>
          <div className="intro-stats">
            {[
              { icon: Layers, text: "10 môn học" },
              { icon: GraduationCap, text: "Lớp 1–12" },
              { icon: NewtonCradle, text: "50 mô phỏng Vật lý" },
              { icon: Atom, text: "100 mô hình Hóa học" },
            ].map(({ icon: Icon, text }) => (
              <div key={text}>
                <Icon aria-hidden="true" size={25} />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="intro-container intro-sections">
        <section id="intro-features" className="intro-feature-section">
          <h2 data-reveal>Một không gian, nhiều cách học</h2>
          <div className="intro-features">
            {features.map(({ tab, title, text, icon: Icon, tone }) => (
              <article
                key={tab}
                className={"intro-feature intro-tone-" + tone}
                data-reveal
              >
                <span className="intro-icon">
                  <Icon aria-hidden="true" size={28} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
                <button
                  onClick={() => onNavigate(tab)}
                  aria-label={"Khám phá " + title}
                >
                  Khám phá <ArrowRight size={17} />
                </button>
              </article>
            ))}
          </div>
        </section>
        <section id="intro-learning" className="intro-learning" data-reveal>
          <h2>Bắt đầu từ điều bạn muốn hiểu</h2>
          <div className="intro-steps">
            {[
              {
                icon: Search,
                title: "Chọn nội dung",
                image: lessonPreview, alt: "Kho kiến thức mở bài Hình chữ nhật và hình hộp chữ nhật",
                text: "Tìm bài theo môn và lớp.",
              },
              {
                icon: MessageCircle,
                title: "Quan sát và đặt câu hỏi",
                image: projectilePreview, alt: "Quỹ đạo và thông số của mô phỏng chuyển động ném ngang",
                text: "Khám phá mô hình, hỏi khi cần.",
              },
              {
                icon: Check,
                title: "Thử làm và nhận phản hồi",
                image: feedbackPreview, alt: "Nhận xét bài hình học với điểm làm tốt và phần cần bổ sung",
                text: "Tự luyện tập, xem phần cần bổ sung.",
              },
            ].map(({ icon: Icon, title, text, image, alt }) => (
              <article key={title} className="intro-step">
                <div className="intro-step-heading">
                <span className="intro-icon">
                  <Icon aria-hidden="true" size={27} />
                </span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </div>
                <div className="intro-step-window">
                  <div className="intro-step-chrome" aria-hidden="true"><i/><i/><i/></div>
                  <img src={image} alt={alt} loading="lazy" decoding="async"/>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section id="intro-benefits" className="intro-benefits" data-reveal>
          <h2>Học chủ động theo nhịp độ của bạn</h2>
          <ul>
            {[
              "Dễ hình dung kiến thức.",
              "Từng bước hiểu cách làm.",
              "Nhận phản hồi để tiến bộ.",
            ].map((text) => (
              <li key={text}>
                <Check aria-hidden="true" size={20} />
                {text}
              </li>
            ))}
          </ul>
          <button
            className="intro-primary"
            onClick={() => onNavigate("assistant")}
          >
            Vào Trợ lý AI <ArrowRight size={18} />
          </button>
          <p>Bấm logo EduMind STUDY để mở lại trang giới thiệu.</p>
        </section>
        <footer className="intro-footer">
          <span className="font-bold">EduMind STUDY</span>
          <p>AI hỗ trợ học tập; kết quả chấm cần được giáo viên xem xét.</p>
        </footer>
      </div>
    </div>
  );
}
