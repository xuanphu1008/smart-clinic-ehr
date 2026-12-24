const TONES = [
  "bg-rose text-rose-foreground",
  "bg-blue text-blue-foreground",
  "bg-violet text-violet-foreground",
  "bg-olive text-olive-foreground",
  "bg-sand text-sand-foreground",
  "bg-sky text-sky-foreground",
];

export function personTone(profileIds: string[], id: string): string {
  const position = profileIds.indexOf(id);
  return position < 0 ? "bg-muted text-foreground" : TONES[position % TONES.length];
}
