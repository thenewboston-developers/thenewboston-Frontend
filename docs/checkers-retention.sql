-- PostHog HogQL (America/New_York). Use all dates and turn on
-- "Filter out internal and test users" in the SQL editor. Do not shorten the history.
-- Nov 20 is the first tracked pageview. A cleared browser or unlinked device can look new.
-- Legacy = original untagged welcome offer. These cohorts are observational.
-- Use person_id across signup. Before interpreting, recheck that anonymous and
-- signed-in events in signup sessions resolve to the same person, and inspect
-- production test traffic. The built-in filter alone left staff events in the data.
-- Exposure must occur during the first observed production session, starting signed out at /.
-- Require a guest match within 60 seconds of the matching click. Count the first such
-- match only. Server guest events retain the starting session, so cap play at an hour.
-- Timeouts and resignations are excluded from finishes. D7 is a new-session pageview
-- anywhere on the seventh calendar day after the first move. Only report fully elapsed days.
-- Measure D7 for all exposed visitors as well, to avoid selecting only successful players.
-- The legacy offer used any intersection. Quick play requires half of the button on screen.
-- Compare d7_players / mature_plays and d7_finishers / mature_finishes.
WITH visits AS (
    SELECT
        person_id AS visitor,
        argMinIf($session_id, timestamp, event = '$pageview') AS first_session,
        argMinIf(properties.$pathname, timestamp, event = '$pageview') AS landing,
        argMinIf(isNull(properties.$user_id), timestamp, event = '$pageview') AS guest_landing,
        groupUniqArrayIf((toDate(timestamp), $session_id), event = '$pageview') AS visits_by_day,
        minIf(timestamp, event = 'welcome_game_shown') AS shown_at,
        argMinIf($session_id, timestamp, event = 'welcome_game_shown') AS shown_session,
        argMinIf(coalesce(properties.variant, 'legacy'), timestamp, event = 'welcome_game_shown') AS offer,
        groupArrayIf((timestamp, $session_id, coalesce(properties.variant, 'legacy')),
                     event = 'welcome_action_clicked') AS clicks
    FROM events
    WHERE timestamp >= '2026-11-20' AND timestamp < now() AND {filters}
        AND properties.$host = 'thenewboston.net'
        AND NOT isLikelyBot(properties.$raw_user_agent)
        AND notEmpty($session_id)
        AND (event = '$pageview'
            OR (event = 'welcome_game_shown' AND properties.game = 'checkers')
            OR (event = 'welcome_action_clicked' AND properties.action = 'play_checkers'))
        AND person_id NOT IN (
            SELECT person_id FROM events
            WHERE timestamp >= '2026-11-20' AND timestamp < now() AND properties.internal_traffic = true
        )
    GROUP BY visitor
    HAVING countIf(event = 'welcome_game_shown') > 0 AND first_session = shown_session
        AND landing = '/' AND guest_landing AND offer IN ('legacy', 'quick_play', 'standard')
), matches AS (
    SELECT
        person_id AS player, $session_id AS sid, properties.match_key AS match_key,
        if(properties.quick_play = true, 'quick_play', 'standard') AS kind,
        minIf(timestamp, event = 'game_started') AS started_at,
        minIf(timestamp, event = 'game_engaged') AS played_at,
        minIf(timestamp, event = 'game_completed'
            AND properties.finish_reason IN ('no_moves', 'repetition', 'no_progress')) AS finished_at,
        minIf(timestamp, event = 'game_completed' AND properties.finish_reason = 'timeout') AS timeout_at
    FROM events
    WHERE timestamp >= '2026-12-17' AND timestamp < now() AND {filters}
        AND event IN ('game_started', 'game_engaged', 'game_completed')
        AND properties.game = 'checkers' AND properties.mode = 'computer' AND properties.auth_state = 'guest'
        AND coalesce(properties.is_rematch, false) = false
        AND notEmpty(properties.match_key)
    GROUP BY player, sid, match_key, kind
    HAVING countIf(event = 'game_started') > 0
), candidates AS (
    SELECT
        visitor, offer, first_session, visits_by_day, shown_at, started_at, played_at, finished_at, timeout_at,
        arrayExists(c -> c.1 >= shown_at AND c.2 = first_session AND c.3 = offer, clicks) AS clicked,
        kind = if(offer = 'legacy', 'standard', offer)
            AND arrayExists(c -> c.1 >= shown_at AND c.2 = first_session AND c.3 = offer
                AND started_at >= c.1 AND started_at < c.1 + INTERVAL 1 MINUTE, clicks) AS launched,
        row_number() OVER (PARTITION BY visitor ORDER BY launched DESC, started_at, match_key) AS attempt
    FROM visits LEFT JOIN matches ON visitor = player AND first_session = sid
), funnel AS (
    SELECT
        offer, clicked, launched, launched AND timeout_at >= started_at AS timed_out,
        launched AND played_at >= started_at AND played_at < started_at + INTERVAL 1 HOUR AS played,
        played AND finished_at >= played_at AND finished_at < started_at + INTERVAL 1 HOUR AS finished,
        toDate(shown_at) + INTERVAL 7 DAY AS exposure_day_seven,
        exposure_day_seven < toDate(now()) AS exposure_mature,
        exposure_mature AND arrayExists(v -> v.1 = exposure_day_seven AND v.2 != first_session, visits_by_day) AS visit_return,
        toDate(played_at) + INTERVAL 7 DAY AS day_seven,
        -- today() can roll over at UTC midnight before the project day ends.
        played AND day_seven < toDate(now()) AS mature,
        mature AND arrayExists(v -> v.1 = day_seven AND v.2 != first_session, visits_by_day) AS returned
    FROM candidates WHERE attempt = 1
)
SELECT
    offer, count() AS exposed, countIf(clicked) AS clicks, countIf(launched) AS starts,
    countIf(timed_out) AS timeouts, countIf(played) AS first_plays, countIf(finished) AS finishes,
    countIf(played AND NOT mature) AS pending_d7, countIf(mature) AS mature_plays,
    countIf(returned) AS d7_players, countIf(mature AND finished) AS mature_finishes,
    countIf(returned AND finished) AS d7_finishers,
    countIf(exposure_mature) AS mature_exposed, countIf(visit_return) AS d7_visitors,
    round(100 * countIf(finished) / nullIf(countIf(played), 0), 1) AS finish_pct,
    round(100 * countIf(returned AND finished) / nullIf(countIf(mature AND finished), 0), 1) AS finisher_d7_pct,
    round(100 * countIf(visit_return) / nullIf(countIf(exposure_mature), 0), 1) AS visitor_d7_pct
FROM funnel GROUP BY offer ORDER BY offer
LIMIT 10
