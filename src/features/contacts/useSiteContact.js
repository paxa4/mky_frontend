import { useEffect, useRef, useState } from "react";
import { getSiteContactInfo, mergeSiteContact } from "./siteContacts.js";

export default function useSiteContact(path, fallback = null) {
  const [contact, setContact] = useState(fallback);
  // fallback часто передают литералом — новый объект на каждый рендер. Если поставить его
  // в зависимости, контакты будут загружаться бесконечно; поэтому берём последний из ref,
  // а загрузку запускаем только при смене path.
  const fallbackRef = useRef(fallback);
  useEffect(() => {
    fallbackRef.current = fallback;
  });

  useEffect(() => {
    let active = true;
    const currentFallback = fallbackRef.current;
    setContact(currentFallback);
    getSiteContactInfo()
      .then((records) => {
        if (active) setContact(mergeSiteContact(path, currentFallback, records));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [path]);

  return contact;
}
