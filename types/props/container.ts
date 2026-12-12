import { Format } from "../format";

export interface ContainerProps {
    initialContent: string;
    initialFormat: Format;
    /** When false, only the source editor is shown (used by `/editor`). */
    showPreview?: boolean;
}
