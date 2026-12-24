export function Avatar({ name, tone }: { name: string; tone: string }) {
  const givenName = name.trim().split(/\s+/).pop() ?? "";

  return (
    <span
      aria-hidden="true"
      data-initial={givenName.charAt(0).toLocaleUpperCase("vi")}
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full font-semibold before:content-[attr(data-initial)] ${tone}`}
    />
  );
}
