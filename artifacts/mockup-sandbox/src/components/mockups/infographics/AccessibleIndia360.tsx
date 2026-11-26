import {
  Accessibility,
  ArrowRight,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileText,
  Globe2,
  HeartHandshake,
  MapPinned,
  MessageSquareWarning,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

const navy = "#173566";
const ink = "#14233b";
const orange = "#f28a24";
const teal = "#087f78";

const features = [
  {
    icon: MapPinned,
    title: "Find places",
    text: "Explore public places on an OpenStreetMap-powered map with place details and accessibility status.",
    color: "#e9f0ff",
    iconColor: navy,
  },
  {
    icon: Accessibility,
    title: "See access by need",
    text: "Compare mobility, visual, hearing, cognitive and communication access—not one yes/no label.",
    color: "#e7f6f3",
    iconColor: teal,
  },
  {
    icon: MessageSquareWarning,
    title: "Report barriers",
    text: "Describe where a barrier occurs, who it affects and what could improve the experience.",
    color: "#fff1e4",
    iconColor: orange,
  },
  {
    icon: Camera,
    title: "Attach evidence",
    text: "Add photos to reports so decision-makers and the community can understand the issue.",
    color: "#f2ecff",
    iconColor: "#7450a8",
  },
  {
    icon: UsersRound,
    title: "Verify together",
    text: "Community members can review reports and help keep place information current.",
    color: "#e9f5eb",
    iconColor: "#367e49",
  },
  {
    icon: BarChart3,
    title: "See patterns",
    text: "Dashboards and ward summaries help reveal where barriers and improvements are concentrated.",
    color: "#eaf3fb",
    iconColor: "#2c6c9f",
  },
];

const dimensions = [
  ["Mobility", "Continuous, step-free movement"],
  ["Visual", "Tactile, audio and high-contrast access"],
  ["Hearing", "Visual information and communication"],
  ["Cognitive", "Clear, predictable information"],
  ["Communication", "Accessible ways to ask and respond"],
];

const stages = [
  { number: "01", title: "MAP", text: "Places and access conditions", icon: MapPinned },
  { number: "02", title: "REPORT", text: "Barriers with lived experience", icon: MessageSquareWarning },
  { number: "03", title: "REVIEW", text: "Community and professional evidence", icon: ClipboardCheck },
  { number: "04", title: "ACT", text: "Prioritise practical improvements", icon: Building2 },
  { number: "05", title: "RECHECK", text: "Verify changes and refresh the map", icon: CheckCircle2 },
];

export function AccessibleIndia360() {
  return (
    <main
      className="mx-auto w-[1050px] bg-[#f7f6f2] px-[54px] py-[48px] font-sans text-[#14233b]"
      style={{ minHeight: 1720 }}
    >
      <header className="relative overflow-hidden rounded-[30px] bg-[#173566] px-12 py-10 text-white">
        <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[34px] border-white/5" />
        <div className="absolute -bottom-32 right-44 h-64 w-64 rounded-full border-[28px] border-orange-400/10" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f28a24]">
            <HeartHandshake size={25} strokeWidth={2.2} />
          </div>
          <div className="text-[14px] font-bold tracking-[0.16em] text-white/75">
            ACCESSIBLE INDIA 360
          </div>
          <div className="ml-auto rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/75">
            FEATURE + CAPACITY OVERVIEW
          </div>
        </div>

        <div className="relative mt-10 grid grid-cols-[1fr_250px] items-end gap-8">
          <div>
            <p className="mb-3 text-[13px] font-bold uppercase tracking-[0.2em] text-[#ffbf74]">
              Make access visible. Make change possible.
            </p>
            <h1 className="max-w-[620px] text-[47px] font-extrabold leading-[1.08] tracking-[-0.04em]">
              A better journey
              <br />
              starts with knowing
              <br />
              <span className="text-[#ff9b38]">where barriers are.</span>
            </h1>
            <p className="mt-5 max-w-[600px] text-[17px] leading-7 text-blue-100">
              Access360 connects people, place information and evidence so
              accessibility can improve one public space—and one journey—at a
              time.
            </p>
          </div>
          <div className="relative flex h-[210px] items-center justify-center">
            <div className="absolute h-[190px] w-[190px] rounded-full border border-dashed border-white/25" />
            <div className="absolute h-[138px] w-[138px] rounded-full border border-white/20" />
            <div className="absolute h-[84px] w-[84px] rounded-full bg-[#f28a24] shadow-[0_12px_50px_rgba(242,138,36,.35)]" />
            <Accessibility className="relative z-10 text-white" size={48} strokeWidth={1.7} />
            <span className="absolute left-2 top-12 rounded-lg bg-white/10 px-2.5 py-1.5 text-[10px] font-semibold">
              LIVED EXPERIENCE
            </span>
            <span className="absolute right-0 top-14 rounded-lg bg-white/10 px-2.5 py-1.5 text-[10px] font-semibold">
              BETTER PLACES
            </span>
            <span className="absolute bottom-8 left-10 rounded-lg bg-white/10 px-2.5 py-1.5 text-[10px] font-semibold">
              SHARED EVIDENCE
            </span>
          </div>
        </div>
        <div className="relative mt-8 flex items-center gap-2 text-[12px] font-medium text-blue-100/80">
          <span className="h-1.5 w-6 rounded-full bg-[#ff9933]" />
          <span className="h-1.5 w-6 rounded-full bg-white" />
          <span className="h-1.5 w-6 rounded-full bg-[#138808]" />
          A civic platform designed around dignity, participation and action
        </div>
      </header>

      <section className="mt-7 grid grid-cols-3 gap-4">
        {[
          { value: "5", label: "access dimensions", note: "not a single accessibility score" },
          { value: "20", label: "demo places mapped", note: "sample data in Navanagar" },
          { value: "6", label: "demo barrier reports", note: "illustrative workflow records" },
        ].map((metric, index) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-[#e1e5eb] bg-white px-5 py-4 shadow-[0_3px_12px_rgba(23,53,102,.04)]"
          >
            <div className="flex items-end gap-3">
              <strong
                className="text-[36px] font-extrabold leading-none tracking-[-0.05em]"
                style={{ color: [navy, orange, teal][index] }}
              >
                {metric.value}
              </strong>
              <span className="pb-0.5 text-[14px] font-bold text-[#24334b]">{metric.label}</span>
            </div>
            <p className="mt-2 text-[11px] text-[#728096]">{metric.note}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ed8120]">
              What the app enables today
            </p>
            <h2 className="mt-1 text-[28px] font-extrabold tracking-[-0.03em]">
              From finding a place to improving it
            </h2>
          </div>
          <span className="rounded-full bg-[#e8edf5] px-3 py-1.5 text-[10px] font-bold text-[#173566]">
            CURRENT MVP
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3.5">
          {features.map(({ icon: Icon, title, text, color, iconColor }, index) => (
            <article
              key={title}
              className="min-h-[150px] rounded-2xl border border-[#e1e5eb] bg-white p-4.5 shadow-[0_3px_12px_rgba(23,53,102,.035)]"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: color, color: iconColor }}
                >
                  <Icon size={20} strokeWidth={2} />
                </div>
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f2f4f7] text-[10px] font-bold text-[#758197]">
                  {String(index + 1).padStart(2, "0")}
                </div>
              </div>
              <h3 className="mt-3 text-[15px] font-bold text-[#172943]">{title}</h3>
              <p className="mt-1.5 text-[11px] leading-[1.55] text-[#65738a]">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-[1fr_0.9fr] gap-4">
        <div className="rounded-2xl bg-[#eaf5f2] p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#087f78]">
              <Accessibility size={19} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087f78]">
                Disability-specific by design
              </p>
              <h3 className="text-[17px] font-extrabold text-[#173b48]">
                Access is not one-size-fits-all
              </h3>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {dimensions.map(([name, description], i) => (
              <div key={name} className="flex items-center gap-2.5">
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                  style={{ backgroundColor: [navy, teal, orange, "#7450a8", "#367e49"][i] }}
                >
                  {i + 1}
                </span>
                <span className="min-w-[105px] text-[11px] font-bold text-[#26394a]">{name}</span>
                <span className="text-[10px] text-[#667b83]">{description}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#fff1e4] p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#e17b1b]">
              <ShieldCheck size={19} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#bf6818]">
                Trust through transparency
              </p>
              <h3 className="text-[17px] font-extrabold text-[#4c331f]">
                Different evidence. Clear labels.
              </h3>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {[
              ["Community report", "Lived experience and observations"],
              ["AI-assisted assessment", "Potential barrier—not a verdict"],
              ["Professional verification", "Recommended when assessment requires expertise"],
            ].map(([label, copy]) => (
              <div key={label} className="border-l-2 border-[#f1a24f] pl-3">
                <p className="text-[11px] font-bold text-[#563a21]">{label}</p>
                <p className="mt-0.5 text-[10px] leading-4 text-[#80664f]">{copy}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-white/70 px-3 py-2 text-[10px] font-semibold leading-4 text-[#8a5727]">
            The app supports accessibility work. It does not certify legal compliance.
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-[24px] bg-[#173566] px-6 py-6 text-white">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb56c]">
              How local insight can become public improvement
            </p>
            <h2 className="mt-1 text-[25px] font-extrabold tracking-[-0.03em]">
              A repeatable action loop
            </h2>
          </div>
          <Compass size={27} className="mb-1 text-[#ff9b38]" />
        </div>
        <div className="mt-5 grid grid-cols-5 gap-2">
          {stages.map(({ number, title, text, icon: Icon }, index) => (
            <div key={title} className="relative rounded-xl border border-white/15 bg-white/[0.07] p-3">
              {index < stages.length - 1 && (
                <ArrowRight className="absolute -right-[15px] top-8 z-10 text-[#ffae59]" size={17} />
              )}
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold tracking-wide text-[#ffb56c]">{number}</span>
                <Icon size={17} className="text-blue-100" />
              </div>
              <p className="mt-3 text-[11px] font-extrabold tracking-[0.08em]">{title}</p>
              <p className="mt-1 text-[9px] leading-[1.45] text-blue-100/75">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#087f78]">
              Capacity to grow
            </p>
            <h2 className="mt-1 text-[25px] font-extrabold tracking-[-0.03em]">
              A path from city pilots to national insight
            </h2>
          </div>
          <span className="rounded-full bg-[#e4f3ef] px-3 py-1.5 text-[10px] font-bold text-[#087f78]">
            POTENTIAL — NOT CURRENT COVERAGE
          </span>
        </div>
        <div className="grid grid-cols-[1.2fr_0.8fr] gap-4">
          <div className="rounded-2xl border border-[#dfe5e8] bg-white p-5">
            <div className="space-y-2">
              {[
                ["01", "Pilot", "Validate data and reporting with disabled people in a city"],
                ["02", "Connect", "Bring in local bodies, institutions and accessibility auditors"],
                ["03", "Expand", "Extend place coverage through districts, states and regions"],
                ["04", "Learn", "Use verified patterns to guide investment and track progress"],
              ].map(([number, title, detail], i) => (
                <div key={number} className="flex items-center gap-3">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: [navy, teal, orange, "#367e49"][i] }}
                  >
                    {number}
                  </span>
                  <span className="w-[72px] text-[11px] font-extrabold text-[#20334c]">{title}</span>
                  <span className="text-[10px] leading-4 text-[#718096]">{detail}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-2xl bg-[#e9eef8] p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#173566]">
              <Globe2 size={21} />
            </div>
            <div className="mt-4">
              <h3 className="text-[15px] font-extrabold text-[#173566]">What national scale needs</h3>
              <p className="mt-2 text-[10px] leading-[1.6] text-[#5d6e87]">
                Trusted local partners, multilingual participation, professional
                audit capacity, maintained place data and institutions able to
                act on findings.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-[#cfd9e9] pt-3 text-[10px] font-bold text-[#173566]">
              <FileText size={15} />
              Measure progress, not just places mapped
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-7 flex items-start justify-between gap-6 border-t border-[#dce2e8] pt-4 text-[9px] leading-[1.55] text-[#718096]">
        <p className="max-w-[640px]">
          <strong className="text-[#33445b]">About the figures:</strong> 20 places and 6 reports are
          illustrative demo records for Navanagar, not live national coverage or impact results.
          National expansion depends on partnerships, trusted data and sustained local participation.
        </p>
        <p className="shrink-0 text-right font-semibold">
          ACCESS360 · FEATURE OVERVIEW
          <br />
          OpenStreetMap-powered · Community-centred
        </p>
      </footer>
    </main>
  );
}

