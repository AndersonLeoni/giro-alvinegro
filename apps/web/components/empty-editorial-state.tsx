export function EmptyEditorialState({
  eyebrow = 'ESPAÇO EDITORIAL',
  title = 'A primeira notícia ainda vai chegar.',
  description = 'Esta área está pronta para receber matérias publicadas. Por enquanto, preferimos deixar o espaço aberto a preencher com informação inventada.',
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty-state">
      <div className="empty-symbol" aria-hidden="true">
        <span>GA</span>
        <i />
      </div>
      <div className="empty-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <span className="empty-index" aria-hidden="true">01</span>
    </div>
  );
}
