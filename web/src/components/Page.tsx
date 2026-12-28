/** Narrow, as nucleus-assistant and tutor-tracker; `wide` for a report, which uses a desktop's width (#12). */
export const WIDTH = { narrow: 'max-w-xl px-4', wide: 'max-w-[1240px] px-4 sm:px-8' };

export default function Page({ wide = false, children }: { wide?: boolean; children: React.ReactNode }) {
  return <main className={`mx-auto flex flex-col gap-4 py-4 ${WIDTH[wide ? 'wide' : 'narrow']}`}>{children}</main>;
}

/** Small explanatory text. */
export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-[13px] leading-[1.4] text-[#4a5568]">{children}</p>;
}
