"use client";

import { useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { User } from "@/lib/types";
import Link from "next/link";
import { Search } from "lucide-react";

export function ProfileSearch({ users }: { users: User[] }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [filteredUsers, setFilteredUsers] = useState<
    { user: User; matchedAlt?: string }[]
  >([]);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLInputElement>(null);

  const isFocused = () =>
    popoverRef.current?.contains(document.activeElement) ||
    triggerRef.current?.contains(document.activeElement);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    const query = newValue.toLowerCase();
    setFilteredUsers(
      users.flatMap((user) => {
        if (user.runescapeName?.toLowerCase().includes(query)) {
          return [{ user }];
        }
        const matchedAlt = user.altNames?.find((alt) =>
          alt.toLowerCase().includes(query)
        );
        return matchedAlt ? [{ user, matchedAlt }] : [];
      })
    );
    setValue(newValue);
    setOpen(true);
  };

  const handleBlur = () => {
    setTimeout(() => {
      if (!isFocused()) {
        setOpen(false);
        setValue("");
      }
    }, 0);
  };

  return (
    <search className="flex flex-col gap-1 w-full max-w-96 mx-auto p-1">
      <Popover open={open} modal={false}>
        <PopoverTrigger asChild>
          <div className="relative w-full">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground size-5"
            />
            <Input
              type="search"
              aria-label="Search clan member profiles"
              autoComplete="off"
              onFocus={(event) => {
                event.preventDefault();
              }}
              onBlur={handleBlur}
              ref={triggerRef}
              value={value}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search to see other profiles"
              className="w-full bg-input h-12 px-10 text-base sm:text-lg placeholder:text-base sm:placeholder:text-lg focus-visible:ring-2"
            />
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="w-(--radix-popover-trigger-width) max-h-[min(24rem,60dvh)] p-2 overflow-y-auto overflow-x-hidden overscroll-contain"
          forceMount
          ref={popoverRef}
          onBlur={handleBlur}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {filteredUsers.length > 0 ? (
            <ul className="flex flex-col items-start h-fit gap-1">
              {filteredUsers.map(({ user, matchedAlt }) => (
                <li key={user.id} className="w-full">
                  <Link
                    href={`/profile/${user.runescapeName}`}
                    className="flex items-center gap-4 p-2 py-3 w-full min-w-0 rounded-lg border border-transparent outline-none hover:text-accent-foreground hover:bg-accent hover:border-foreground focus-visible:bg-accent focus-visible:border-foreground"
                  >
                    <div className="relative size-12 shrink-0 rounded-full overflow-hidden bg-accent">
                      {user.discordImg && (
                        <Image
                          src={user.discordImg}
                          alt=""
                          sizes="48px"
                          fill
                          className="object-contain"
                        />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-lg sm:text-xl truncate">
                        {user.runescapeName}
                      </span>
                      {matchedAlt && (
                        <span className="text-sm text-muted-foreground truncate">
                          Alt: {matchedAlt}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-2 py-12 text-lg text-muted-foreground text-center">
              No results found
            </div>
          )}
        </PopoverContent>
      </Popover>
    </search>
  );
}
