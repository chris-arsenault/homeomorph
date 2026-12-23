import type { ReactNode } from "react";

const ink = "#132c38",
  shell = "#fff3da",
  brass = "#f5b951",
  ceramic = "#c1d0c8",
  orange = "#ff783b",
  glass = "#78efdc";

function Uniform({ coat, trim }: Readonly<{ coat: string; trim: string }>) {
  return (
    <>
      <path fill="#425664" d="M22 40 17 53q-7 6 3 7h8l5-10 2 7 12-1v-5l-4-3-3-12z" />
      <path d="M17 54h13m5-2 10-1" stroke={ink} strokeWidth="4" />
      <path fill={coat} d="M41 25q9 2 9 12l-5 6-7-8z" />
      <path fill={coat} d="M22 25h18q6 6 3 20-11 5-23 0l2-5q-4 4-10 2l-2-6q2-10 12-11Z" />
      <path
        fill={ink}
        opacity=".33"
        stroke="none"
        d="M20 28q2 14 13 12l8-1 1 6q-8 4-22 0l2-6-9 2z"
      />
      <path fill={trim} d="m15 28 9-6 19 4-4 9-13-2-7 6z" />
      <path fill={ink} d="m23 41 20-3v4l-21 3z" />
      <path fill={brass} strokeWidth="1.5" d="M33 39h6v6h-6z" />
    </>
  );
}

function Face({ skin }: Readonly<{ skin: string }>) {
  return (
    <>
      <path fill={skin} d="M22 19Q21 6 36 6q12 0 10 13l3 4-3 2q-1 8-12 6l-8-4q-8 0-7-6z" />
      <path fill={ink} stroke="none" opacity=".22" d="m26 16 7-1-2 10 5 5-9-4z" />
      <path stroke={ink} fill="none" strokeWidth="2" d="m34 18 4 1m5 0 2-1m-5 9h3" />
      <path fill={ink} d="M37 22v1m7-2v1" />
    </>
  );
}

function Mara() {
  return (
    <>
      <circle cx="21" cy="9" r="8" fill="#46333c" />
      <Uniform coat="#117d84" trim={brass} />
      <Face skin="#864836" />
      <path fill="#392f3b" d="M19 21Q12 1 34 3q14 1 14 12l-8-3-13 8-1 5q-3-6-7-4Z" />
      <path fill="none" stroke="#77494a" d="M23 16q8-2 12-8" />
      <path fill={shell} d="M7 33 24 28l6 18-14 7-9-5z" />
      <path fill="#2baaac" stroke="none" d="m11 36 10-3 4 11-9 4-4-2z" />
      <path fill={brass} d="M45 33h10v9H45zM50 33V19" />
      <circle cx="50" cy="17" r="3" fill={glass} />
    </>
  );
}
function Iven() {
  return (
    <>
      <path fill={brass} d="M29 28Q9 14 2 22l5 3-4 5 20 4z" />
      <Uniform coat="#256982" trim={brass} />
      <Face skin="#d89861" />
      <path fill="#382b30" d="M17 20q-8-6-1-10-2-8 8-6 5-6 12-1 13-4 13 9l-18 4-6 7z" />
      <circle fill={glass} cx="24" cy="12" r="5" stroke={brass} />
      <circle fill={glass} cx="38" cy="9" r="5" stroke={brass} />
      <path fill={ceramic} d="M48 34 60 19l-4 16-9 9-4-4z" />
      <path fill={glass} d="M10 37 24 32l4 12-15 4z" />
      <path stroke={ink} fill="none" strokeWidth="1.5" d="m15 42 3-4 3 2 2-3" />
    </>
  );
}
function Sela() {
  return (
    <>
      <path fill="#d7e3dd" d="M17 16q-8 6-4 14-11 11-1 19l12-24z" />
      <Uniform coat={shell} trim="#37b6a2" />
      <Face skin="#aa6643" />
      <path fill="#f2eee2" d="M19 25Q9 13 19 9 22 0 32 4q14-3 15 10l-18 1-4 10z" />
      <path fill={shell} d="m16 15 28-6 2 7-26 5z" />
      <path fill="none" stroke="#e94f39" d="m34 10 1 7m-4-3 7-1" />
      <rect fill="#fdf2d6" x="6" y="31" rx="4" width="24" height="20" />
      <path fill="none" stroke="#d84937" strokeWidth="5" d="M18 34v14m-7-7h14" />
      <path fill={glass} d="m45 33 5-6 6 4-6 9-5-1z" />
    </>
  );
}
function Tarn() {
  return (
    <>
      <path fill="#6d7a7d" d="M7 20h16v25H7zM7 26H4v13h3" />
      <Uniform coat="#217674" trim="#df813e" />
      <Face skin="#edbb91" />
      <path fill="#b9ced3" d="M22 15v10l10 6q10 6 16-4l-2-3-8 3-10-6-1-6z" />
      <path fill={orange} d="M16 14Q17 2 31 3q14-1 16 10l5 1v4l-36 2-3-4z" />
      <path fill="none" stroke="#bf452a" d="M28 6v7m-9 2 26-2" />
      <path fill={ceramic} d="m40 48 9-17q-9-8 1-16l1 9 6-1 3-6q6 13-5 16l-8 18z" />
      <path fill={brass} d="M10 33h11v12H10z" />
    </>
  );
}
function Nera() {
  return (
    <>
      <Uniform coat={shell} trim={orange} />
      <Face skin="#efba94" />
      <path fill="#202634" d="M14 27Q10 4 27 3q21-4 19 11H29l-1 15z" />
      <path fill="none" stroke={ceramic} d="M18 15q4-11 17-8" />
      <path fill={orange} d="m16 18 9-3 3 10-10 3z" />
      <path fill="none" d="M26 24q4 6 12 4" />
      <path fill="#326377" d="M8 30h19v20H8z" />
      <path fill="none" stroke={glass} d="m12 35 6 5-6 5m10-10v10" />
      <path fill={glass} d="M42 34h12v6H42z" />
    </>
  );
}

function Visor() {
  return (
    <>
      <path fill={shell} d="M17 17Q17 4 32 4t16 14l-3 9-14 4-12-6z" />
      <path fill={ink} d="m27 17 21-2v8l-18 2z" />
      <path stroke={glass} d="m33 20 9-1" />
      <path fill={orange} d="m24 6 8-2 4 10-8 1zM16 15h8v11h-8z" />
    </>
  );
}
const equipment: Record<string, ReactNode> = {
  "retrieval-officer": (
    <>
      <path fill={ceramic} d="m12 33 43-6 3 9-40 6z" />
      <path fill={orange} d="M23 32h20v9H23z" />
      <circle fill={ink} cx="29" cy="38" r="6" />
      <circle fill={brass} cx="29" cy="38" r="4" />
    </>
  ),
  "brace-carrier": (
    <>
      <path fill={shell} d="m31 24 25-6 4 24-11 12-14-5z" />
      <path fill={orange} stroke="none" d="m34 29 20-5 2 10-20 5z" />
      <path strokeWidth="5" d="m38 31 14-3" />
    </>
  ),
  "lock-engineer": (
    <>
      <path fill={brass} d="m9 19 11 1v25H8zM41 31l15-11 4 6-8 8 5 5-10 7z" />
      <path stroke={ink} d="m14 25 1 12m5-26 26-3" />
    </>
  ),
  surveyor: (
    <>
      <path fill={orange} d="m8 44 44-16 2 5L11 52z" />
      <path fill={ink} d="M34 21 55 16l4 10-24 4z" />
      <path stroke="#ffb169" d="m52 20 1 4" />
    </>
  ),
  "field-coordinator": (
    <>
      <path fill={orange} d="m8 22 17 5-8 24-13-3zM11 25V6" />
      <circle fill={brass} cx="11" cy="6" r="4" />
      <path fill="none" stroke={shell} d="m11 30 4 4 5-3m-11 6 4 4 5-3" />
    </>
  ),
  "departure-auxiliary": (
    <>
      <path fill="#8daa5a" d="M16 17Q10 1 37 3l14 11-23 1-2 12-7 4z" />
      <path fill={brass} d="m38 37 14-14 7 6-11 14z" />
    </>
  ),
};

function Drone() {
  return (
    <>
      <path fill={ink} d="M9 22h46v17H9z" />
      <path fill={shell} d="m16 19 19-5 12 5 4 15-19 10-19-8Z" />
      <path fill={orange} d="M4 17h12v25H4zM49 17h11v25H49z" />
      <circle cx="30" cy="29" r="10" fill={ink} />
      <circle cx="30" cy="29" r="6" fill={glass} />
      <path fill="none" d="M15 39q-4 21 13 10m21-10q4 21-13 10" />
    </>
  );
}
function Rig() {
  return (
    <>
      <path fill={ink} d="M10 24h44l4 29H38l-6-9-7 10H6z" />
      <path fill={shell} d="M17 8h30l7 20-12 16-24-5-7-13z" />
      <path fill={ink} d="M22 12h19l4 13H19z" />
      <path stroke={glass} d="M25 18h13" />
      <path fill={orange} d="M1 18h15v25H1zM47 16h14v26H47zM21 30h20v7H21z" />
      <path d="m4 25 8 9m-9-2 8 9m40-16 8 9m-9-2 8 9" />
    </>
  );
}
const crew: Record<string, ReactNode> = {
  mara: <Mara />,
  iven: <Iven />,
  sela: <Sela />,
  tarn: <Tarn />,
  nera: <Nera />,
};

function Figure({ template }: Readonly<{ template: string }>) {
  if (crew[template]) return crew[template];
  if (template === "restraint-drone") return <Drone />;
  if (template === "linebreaker-rig") return <Rig />;
  return (
    <g transform="translate(64 0) scale(-1 1)">
      <Uniform coat={shell} trim={orange} />
      <Visor />
      {equipment[template]}
    </g>
  );
}

export function UnitArt({ template }: Readonly<{ template: string }>) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="100%"
      height="100%"
      aria-hidden="true"
      strokeWidth="2.6"
      stroke={ink}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Figure template={template} />
    </svg>
  );
}
