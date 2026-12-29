import { useEffect, useState } from 'react';
import { getEtcIconUrl } from '../domain/mobs';

export function EtcIcon({
  etcId,
  name,
}: {
  etcId?: string;
  name: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [etcId]);
  const src = getEtcIconUrl(etcId, name);
  if (!src || failed) return null;
  return (
    <img
      className="etc-item-icon"
      src={src}
      alt=""
      title={name}
      aria-hidden="true"
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
