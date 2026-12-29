import { useEffect, useState } from 'react';
import { getMobIconUrl } from '../domain/mobs';

export function MobIcon({
  mobId,
  name,
}: {
  mobId: string;
  name: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [mobId]);
  const src = getMobIconUrl(mobId);
  if (!src || failed) return null;
  return (
    <img
      className="mob-select-icon"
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
