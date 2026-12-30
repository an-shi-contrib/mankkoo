import classes from "./StatStrip.module.css";

export interface Stat {
    label: string;
    value: string;
    color?: string;
}

interface StatStripProps {
    stats: Stat[];
}

// Compact row of label-over-value pairs
export default function StatStrip({ stats }: StatStripProps) {
    return (
        <div className={classes.strip}>
            {stats.map(stat => (
                <div key={stat.label} className={classes.cell}>
                    <span className={classes.label}>{stat.label}</span>
                    <b className={classes.value} style={{ color: stat.color }}>{stat.value}</b>
                </div>
            ))}
        </div>
    );
}
