import type { Locale } from "@/lib/i18n";
import ar from "@/lang/pages/ar.json";
import bn from "@/lang/pages/bn.json";
import cs from "@/lang/pages/cs.json";
import da from "@/lang/pages/da.json";
import de from "@/lang/pages/de.json";
import el from "@/lang/pages/el.json";
import en from "@/lang/pages/en.json";
import es from "@/lang/pages/es.json";
import fa from "@/lang/pages/fa.json";
import fi from "@/lang/pages/fi.json";
import fr from "@/lang/pages/fr.json";
import gu from "@/lang/pages/gu.json";
import he from "@/lang/pages/he.json";
import hi from "@/lang/pages/hi.json";
import hu from "@/lang/pages/hu.json";
import id from "@/lang/pages/id.json";
import it from "@/lang/pages/it.json";
import ja from "@/lang/pages/ja.json";
import kn from "@/lang/pages/kn.json";
import ko from "@/lang/pages/ko.json";
import ml from "@/lang/pages/ml.json";
import mr from "@/lang/pages/mr.json";
import ms from "@/lang/pages/ms.json";
import ne from "@/lang/pages/ne.json";
import nl from "@/lang/pages/nl.json";
import no from "@/lang/pages/no.json";
import pa from "@/lang/pages/pa.json";
import pl from "@/lang/pages/pl.json";
import pt from "@/lang/pages/pt.json";
import ro from "@/lang/pages/ro.json";
import ru from "@/lang/pages/ru.json";
import sv from "@/lang/pages/sv.json";
import sw from "@/lang/pages/sw.json";
import ta from "@/lang/pages/ta.json";
import te from "@/lang/pages/te.json";
import th from "@/lang/pages/th.json";
import tl from "@/lang/pages/tl.json";
import tr from "@/lang/pages/tr.json";
import uk from "@/lang/pages/uk.json";
import ur from "@/lang/pages/ur.json";
import vi from "@/lang/pages/vi.json";
import zh from "@/lang/pages/zh.json";

export type PageSeo = { title: string; description: string };

/**
 * Title and description per indexed page path, from lang/pages/<locale>.json.
 * Used only while building pages. Never import this from a client component:
 * every visitor would download the titles of all pages in all languages.
 */
export const LANG_PAGES = {
    ar, bn, cs, da, de, el, en, es, fa, fi, fr, gu, he, hi, hu, id, it, ja, kn, ko, ml,
    mr, ms, ne, nl, no, pa, pl, pt, ro, ru, sv, sw, ta, te, th, tl, tr, uk, ur, vi, zh,
} as Record<Locale, Record<string, PageSeo>>;
