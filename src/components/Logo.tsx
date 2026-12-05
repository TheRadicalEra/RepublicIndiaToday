import Image from "next/image";
import { SITE_NAME } from "@/lib/env";
import logo from "../../public/brand/logo.png";

export function Logo() {
  return (
    <span className="inline-flex items-center rounded-lg dark:bg-white dark:px-1.5 dark:py-1">
      <Image src={logo} alt={SITE_NAME} priority className="h-10 w-auto dark:h-8 sm:h-11 sm:dark:h-9" />
    </span>
  );
}
