"use client";

import { KeyboardEvent, useRef } from "react";
import classes from "./RailList.module.css";

export interface RailItem {
    key: string;
    title: string;
    value?: string;
    secondary?: string;
    secondaryColor?: string;
    // colour dot before the title, so that the rail can be the legend of a pie chart
    dotColor?: string;
}

interface RailListProps {
    items: RailItem[];
    selectedKey: string;
    onSelect: (key: string) => void;
}

// Vertical picker: TabList turned on its side
export default function RailList({ items, selectedKey, onSelect }: RailListProps) {
    const options = useRef<(HTMLLIElement | null)[]>([]);

    function handleKeyDown(event: KeyboardEvent, index: number) {
        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        const next = step !== undefined ? index + step : event.key === "Enter" || event.key === " " ? index : undefined;
        if (next === undefined) return;
        event.preventDefault();
        if (next < 0 || next >= items.length) return;
        onSelect(items[next].key);
        options.current[next]?.focus();
    }

    return (
        <ul className={classes.rail} role="listbox" aria-orientation="vertical">
            {items.map((item, index) => (
                <li
                    key={item.key}
                    ref={element => { options.current[index] = element; }}
                    role="option"
                    aria-selected={item.key === selectedKey}
                    // only the selected item is in the tab order, the arrows move between the others
                    tabIndex={item.key === selectedKey ? 0 : -1}
                    className={`${classes.item} ${item.key === selectedKey ? classes.itemActive : ""}`}
                    onClick={() => onSelect(item.key)}
                    onKeyDown={event => handleKeyDown(event, index)}
                >
                    <span>
                        {item.dotColor && <i className={classes.dot} style={{ backgroundColor: item.dotColor }} />}
                        {item.title}
                    </span>
                    <span className={classes.value}>{item.value}</span>
                    <span className={classes.secondary} style={{ color: item.secondaryColor }}>{item.secondary}</span>
                </li>
            ))}
        </ul>
    );
}
