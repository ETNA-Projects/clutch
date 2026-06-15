import { useState } from "react";
import { Link } from "react-router-dom";
import { useGames } from "../api/queries/useGames";
import { useGroups } from "../api/queries/useGroups";
import { useLeaderboard } from "../api/queries/useLeaderboard";
import { useMatches } from "../api/queries/useMatches";
import { usePredictionHistory } from "../api/queries/useMatches";
import { useUser } from "../api/queries/useUser";
import { Page } from "../components/layout/Page";
import { Icon } from "../components/ui/Icon";
import { Seg } from "../components/ui/Seg";
import { PageSpinner } from "../components/ui/Spinner";
import { GroupCard } from "../features/prono/GroupCard";
import { PredictCard } from "../features/prono/PredictCard";
import { PredictSheet } from "../features/prono/PredictSheet";
import { RankRow } from "../features/prono/RankRow";
import { StatCard } from "../features/prono/StatCard";
import type { GroupMember } from "../types/community";
import type { Match } from "../types/esports";

/** Déduplique les membres de groupe pour le classement amis. */
const dedupeFriends = (members: GroupMember[]): GroupMember[] => {
  const byName = new Map<string, GroupMember>();
  for (const m of members) {
    const known = byName.get(m.name);
    if (!known || known.points < m.points) byName.set(m.name, m);
  }
  return [...byName.values()].sort((a, b) => b.points - a.points);
};

/** Onglet Prono : sous-onglets "Pronos" et "Classement". */
export const PronoPage = () => {
  const { data: groups } = useGroups();
  const { data: matches, isPending } = useMatches();
  const { data: history = [], isPending: isHistoryPending } =
    usePredictionHistory();
  const { data: games } = useGames();
  const { data: user } = useUser();
  const { data: global, isPending: isGlobalPending } = useLeaderboard();
  const [predicting, setPredicting] = useState<Match | null>(null);
  const [view, setView] = useState<"pronos" | "classement">("pronos");

  const toPredict = (matches ?? []).filter((m) => m.status === "upcoming");
  const tagOf = (m: Match) =>
    games?.find((g) => g.id === m.gameId)?.tag ?? m.gameId.toUpperCase();
  const friends = dedupeFriends((groups ?? []).flatMap((g) => g.members));

  return (
    <Page>
      <div className="px-5 pt-4 pb-3">
        <h1 className="text-[24px] leading-none font-semibold tracking-tighter text-ink">
          Pronostics
        </h1>
        <p className="mt-1.5 text-[13px] leading-none font-medium text-dim">
          Devine, marque des points, grimpe
        </p>
      </div>

      {/* Onglets Pronos / Classement */}
      <div className="px-5 pb-4">
        <Seg
          full
          value={view}
          onChange={setView}
          options={[
            { value: "pronos", label: "Pronos" },
            { value: "classement", label: "Classement" },
          ]}
        />
      </div>

      {/* ─── Vue Pronos ─── */}
      {view === "pronos" && (
        <>
          {/* Créer / Rejoindre — en haut, compact */}
          <div className="flex gap-2.5 px-5 pb-5">
            <Link
              to="/prono/group/new?tab=create"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-[13px] font-bold text-on-accent shadow-card transition-transform active:scale-[.96]"
            >
              <Icon name="plus" size={15} strokeWidth={2.6} />
              Créer un groupe
            </Link>
            <Link
              to="/prono/group/new?tab=join"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-4 py-2 text-[13px] font-bold text-ink transition-transform active:scale-[.96]"
            >
              <Icon name="users" size={15} strokeWidth={2.2} />
              Rejoindre
            </Link>
          </div>

          {/* Groupes */}
          {(groups ?? []).length > 0 && (
            <>
              <div className="flex items-baseline justify-between px-5 pb-3">
                <h2 className="text-base leading-none font-bold tracking-tight text-ink">
                  Tes groupes
                </h2>
              </div>
              <div className="scrollbar-none flex gap-3 overflow-x-auto px-5 pb-1">
                {(groups ?? []).map((g) => (
                  <GroupCard key={g.id} group={g} />
                ))}
              </div>
            </>
          )}

          <h2 className="px-5 pt-6 pb-3 text-base leading-none font-bold tracking-tight text-ink">
            À pronostiquer{" "}
            <span className="text-faint">{toPredict.length}</span>
          </h2>
          {isPending && <PageSpinner />}
          <div className="grid grid-cols-1 gap-3 px-5 lg:grid-cols-2">
            {toPredict.map((m) => (
              <PredictCard
                key={m.id}
                match={m}
                gameTag={tagOf(m)}
                onPredict={setPredicting}
              />
            ))}
          </div>

          <div className="flex items-baseline justify-between px-5 pt-7 pb-3">
            <h2 className="text-base leading-none font-bold tracking-tight text-ink">
              Mes pronos passés
            </h2>
            <span className="text-[13px] font-bold text-dim">
              {history.length}
            </span>
          </div>
          {isHistoryPending && <PageSpinner />}
          {!isHistoryPending && history.length === 0 && (
            <p className="px-5 pb-6 text-sm font-medium text-dim">
              Aucun prono terminé pour l'instant.
            </p>
          )}
          <div className="flex flex-col gap-3 px-5 pb-6">
            {history.map(({ match, prediction, points }) => {
              const pickedTeam =
                prediction.pick === "a" ? match.teamA : match.teamB;
              const actualWinner =
                (match.scoreA ?? 0) > (match.scoreB ?? 0)
                  ? match.teamA
                  : match.teamB;
              const exact =
                prediction.scoreA === (match.scoreA ?? 0) &&
                prediction.scoreB === (match.scoreB ?? 0);

              return (
                <div
                  key={match.id}
                  className="rounded-3xl border border-line-2 bg-surface p-4 shadow-soft"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10.5px] font-semibold tracking-wide text-dim uppercase">
                        {match.gameId.toUpperCase()} · {match.phase}
                      </p>
                      <p className="mt-1 text-sm font-bold text-ink">
                        {match.teamA.tag} vs {match.teamB.tag}
                      </p>
                      <p className="mt-1 text-xs font-medium text-dim">
                        {match.date} · {match.time}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-ink px-3 py-2 text-right text-white">
                      <div className="text-xs font-bold uppercase tracking-widest opacity-70">
                        Points
                      </div>
                      <div className="text-lg font-black leading-none">
                        {points ?? 0}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-2xl bg-cream px-3 py-2">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-dim">
                        Mon prono
                      </div>
                      <div className="mt-1 font-bold text-ink">
                        {pickedTeam.tag} {prediction.scoreA}–{prediction.scoreB}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-cream px-3 py-2">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-dim">
                        Résultat
                      </div>
                      <div className="mt-1 font-bold text-ink">
                        {actualWinner.tag} {match.scoreA ?? 0}–
                        {match.scoreB ?? 0}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 text-xs font-semibold text-dim">
                    {exact
                      ? "Score exact."
                      : pickedTeam.tag === actualWinner.tag
                        ? "Bon vainqueur."
                        : "Mauvais vainqueur."}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ─── Vue Classement ─── */}
      {view === "classement" && (
        <div className="px-5">
          {user && (
            <div className="pb-4">
              <StatCard user={user} />
            </div>
          )}

          <LeaderboardInline
            friends={friends}
            global={global ?? []}
            isGlobalPending={isGlobalPending}
            user={user}
          />
        </div>
      )}

      <PredictSheet match={predicting} onClose={() => setPredicting(null)} />
    </Page>
  );
};

/** Sous-composant classement inline avec ses propres sous-onglets amis/mondial. */
const LeaderboardInline = ({
  friends,
  global,
  isGlobalPending,
  user,
}: {
  friends: GroupMember[];
  global: {
    rank: number;
    name: string;
    tag: string;
    points: number;
    countryCode?: string;
    isMe?: boolean;
  }[];
  isGlobalPending: boolean;
  user?: {
    globalRank: number;
    name: string;
    tag: string;
    points: number;
    countryCode?: string;
  } | null;
}) => {
  const [sub, setSub] = useState<"friends" | "global">("friends");
  return (
    <>
      <Seg
        full
        value={sub}
        onChange={setSub}
        options={[
          { value: "friends", label: "Mes amis" },
          { value: "global", label: "Mondial" },
        ]}
      />
      <div className="mt-4 pb-6">
        {sub === "friends" &&
          friends.map((m, i) => (
            <RankRow
              key={m.name}
              rank={i + 1}
              name={m.name}
              tag={m.tag}
              points={m.points}
              isMe={m.isMe}
              topHighlight={i < 3}
            />
          ))}
        {sub === "global" && isGlobalPending && <PageSpinner />}
        {sub === "global" && !isGlobalPending && (
          <>
            {global.map((entry) => (
              <RankRow
                key={entry.rank}
                {...entry}
                topHighlight={entry.rank <= 3}
              />
            ))}
            <p className="py-2 text-center text-lg font-semibold text-faint">
              ···
            </p>
            {user && (
              <RankRow
                rank={user.globalRank}
                name={user.name}
                tag={user.tag}
                points={user.points}
                countryCode={user.countryCode}
                isMe
              />
            )}
          </>
        )}
      </div>
    </>
  );
};
