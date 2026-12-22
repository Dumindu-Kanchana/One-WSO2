// Copyright (c) 2026 WSO2 LLC. (https://www.wso2.com).
//
// WSO2 LLC. licenses this file to you under the Apache License,
// Version 2.0 (the "License"); you may not use this file except
// in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

import { useState, type JSX, type ReactNode } from "react";
import { alpha, Alert, Avatar, Box, Button, Chip, Skeleton, Stack, Typography, type Theme } from "@wso2/oxygen-ui";
import { GlobeIcon, PercentIcon, RefreshCwIcon, UsersIcon } from "@wso2/oxygen-ui-icons-react";
import ErrorNotice from "@components/error-notice/ErrorNotice";
import PageHeader from "@features/sales/cado2/components/page-header/PageHeader";
import {
  useApproverDirectory,
  type ApproverGroup,
  type ApproverRole,
} from "@features/sales/cado2/admin/approvers/api/useApproverDirectory";
import { initials } from "@features/sales/cado2/admin/approvers/initials";

/** The tree's lines. */
const LINE = (t: Theme) => t.palette.divider;
/** How far each step of the chain steps in, and where its line runs (px). */
const STEP_INDENT = 24;
const LINE_X = 12;
const GAP = 8;

/** One person who holds the role. */
function Person({ email, regional }: { readonly email: string; readonly regional: boolean }): JSX.Element {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
      <Avatar
        sx={(t) => ({
          width: 22,
          height: 22,
          fontSize: 10,
          fontWeight: 600,
          bgcolor: alpha(regional ? t.palette.secondary.main : t.palette.primary.main, 0.15),
          color: regional ? "secondary.main" : "primary.main",
        })}
        aria-hidden
      >
        {initials(email)}
      </Avatar>
      <Typography variant="body2" sx={{ userSelect: "text", wordBreak: "break-all" }}>
        {email}
      </Typography>
    </Stack>
  );
}

/** Who holds the role (in a region), or why nobody is shown. */
function GroupPeople({ group, regional }: { readonly group: ApproverGroup; readonly regional: boolean }): JSX.Element {
  if (group.status === "NONE") {
    return (
      <Typography variant="body2" color="warning.main">
        Nobody holds this role{group.region ? ` in ${group.region}` : ""}. Assign it in Asgardeo.
      </Typography>
    );
  }
  if (group.status === "UNAVAILABLE") {
    return (
      <Typography variant="body2" color="text.secondary">
        Couldn&apos;t load the people right now.
      </Typography>
    );
  }
  return (
    <Stack spacing={0.5}>
      {group.approvers.map((e) => (
        <Person key={e} email={e} regional={regional} />
      ))}
    </Stack>
  );
}

/** The regions whose lookup ended so. */
function regionsWith(groups: readonly ApproverGroup[], status: ApproverGroup["status"]): string[] {
  return groups.filter((g) => g.status === status).map((g) => g.region ?? "");
}

/** A role's card: its name, whether it's by region, and who holds it. */
function RoleCard({
  role,
  region,
  step,
}: {
  readonly role: ApproverRole;
  /** The region shown, or null for all. */
  readonly region: string | null;
  readonly step?: number;
}): JSX.Element {
  const groups = role.regional && region ? role.groups.filter((g) => g.region === region) : role.groups;
  return (
    <Box
      role="listitem"
      aria-label={role.roleLabel}
      sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1.5, px: 2, py: 1.25 }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }} flexWrap="wrap" useFlexGap>
        {step ? (
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            Step {step}
          </Typography>
        ) : null}
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {role.roleLabel}
        </Typography>
        <Chip
          size="small"
          variant="outlined"
          color={role.regional ? "secondary" : "default"}
          label={role.regional ? "By region" : "All regions"}
        />
      </Stack>
      {role.regional ? (
        <Stack spacing={0.75}>
          {groups.filter((g) => g.status === "FOUND").map((g) => (
            <Stack key={g.region} direction="row" spacing={1.5} alignItems="flex-start">
              <Typography
                variant="caption"
                sx={{ fontWeight: 600, minWidth: 52, pt: 0.4, color: "text.secondary" }}
                aria-label={`Region ${g.region ?? ""}`}
              >
                {g.region}
              </Typography>
              <Box sx={{ minWidth: 0 }}>
                <GroupPeople group={g} regional />
              </Box>
            </Stack>
          ))}
          {/* The regions with nobody, or that couldn't be read, on one line each. */}
          {regionsWith(groups, "NONE").length > 0 ? (
            <Typography variant="body2" color="warning.main">
              Nobody in {regionsWith(groups, "NONE").join(", ")}. Assign it in Asgardeo.
            </Typography>
          ) : null}
          {regionsWith(groups, "UNAVAILABLE").length > 0 ? (
            <Typography variant="body2" color="text.secondary">
              Couldn&apos;t load {regionsWith(groups, "UNAVAILABLE").join(", ")} right now.
            </Typography>
          ) : null}
        </Stack>
      ) : (
        <GroupPeople group={groups[0]} regional={false} />
      )}
    </Box>
  );
}

/**
 * One node under a branch, joined to the line above it: a line down from the
 * previous node, then across to this one. `indent` steps the chain in.
 */
function TreeItem({ indent, last, children }: { readonly indent: number; readonly last: boolean; readonly children: ReactNode }): JSX.Element {
  return (
    <Box
      sx={{
        position: "relative",
        ml: `${indent}px`,
        pl: 4,
        pt: `${GAP}px`,
        // Down from above: to this card's middle if it's the last, else on past it.
        "&::before": {
          content: '""',
          position: "absolute",
          left: LINE_X,
          top: 0,
          height: last ? `calc(${GAP}px + 22px)` : "100%",
          borderLeft: 2,
          borderColor: LINE,
        },
        // Across to the card.
        "&::after": {
          content: '""',
          position: "absolute",
          left: LINE_X,
          top: `calc(${GAP}px + 22px)`,
          width: 32 - LINE_X,
          borderTop: 2,
          borderColor: LINE,
        },
      }}
    >
      {children}
    </Box>
  );
}

/** A branch's heading card. */
function BranchCard({ icon, title, subtitle }: { readonly icon: ReactNode; readonly title: string; readonly subtitle: string }): JSX.Element {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="center"
      sx={(t) => ({
        bgcolor: "background.paper",
        border: 1,
        borderColor: alpha(t.palette.primary.main, 0.4),
        borderRadius: 1.5,
        px: 2,
        py: 1.25,
        alignSelf: "flex-start",
      })}
    >
      <Box
        sx={(t) => ({
          display: "flex",
          p: 0.75,
          borderRadius: 1,
          bgcolor: alpha(t.palette.primary.main, 0.1),
          color: "primary.main",
        })}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>
    </Stack>
  );
}

/** The roles with nobody in some region, so an Admin sees the gaps first. */
function gaps(roles: readonly ApproverRole[], region: string | null): string[] {
  return roles.flatMap((r) => {
    const none = r.groups.filter((g) => g.status === "NONE" && (!region || !g.region || g.region === region));
    if (none.length === 0) return [];
    const where = none.map((g) => g.region).filter(Boolean);
    return [where.length ? `${r.roleLabel} in ${where.join(", ")}` : r.roleLabel];
  });
}

/**
 * CadO2 Admin → Approvers by Region (D209), as one tree: the approval
 * hierarchy splits into the discount chain (Regional Director → Area GM →
 * CRO → Chief of Staff → CFO → CEO, stepping down as a discount escalates)
 * and the other approvers. Each role appears once; a regional role (D13)
 * lists its holders region by region, so there's no tab per region. A region
 * filter narrows those to one region. People come from Asgardeo, as for the
 * approval emails; roles are assigned there, so the page is read-only.
 */
export default function ApproversPage(): JSX.Element {
  const directory = useApproverDirectory();
  const [region, setRegion] = useState<string | null>(null);

  const body = (() => {
    if (directory.error) {
      return (
        <ErrorNotice error={directory.error} onRetry={() => void directory.refetch()} retrying={directory.isFetching}>
          Couldn&apos;t load the approvers.
        </ErrorNotice>
      );
    }
    if (directory.isPending) {
      return <Skeleton variant="rounded" height={480} aria-label="Loading the approvers" />;
    }
    const d = directory.data;
    if (!d.configured) {
      return (
        <Alert severity="info">
          The approver lookup (Asgardeo) isn&apos;t set up in this environment, so the people can&apos;t be shown.
        </Alert>
      );
    }
    if (d.chain.length === 0 && d.others.length === 0) {
      return <Alert severity="info">No approval roles to show.</Alert>;
    }
    const missing = gaps([...d.chain, ...d.others], region);
    return (
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap role="group" aria-label="Show region">
          <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
            Show:
          </Typography>
          {[null, ...d.regions].map((r) => (
            <Chip
              key={r ?? "ALL"}
              label={r ?? "All regions"}
              clickable
              aria-pressed={region === r}
              color={region === r ? "primary" : "default"}
              variant={region === r ? "filled" : "outlined"}
              onClick={() => setRegion(r)}
            />
          ))}
        </Stack>
        {missing.length > 0 ? (
          <Alert severity="warning">
            Nobody holds {missing.join("; ")}. Quotes needing them wait there until someone is assigned in Asgardeo.
          </Alert>
        ) : null}

        <Box
          sx={(t) => ({
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            p: { xs: 2, md: 3 },
            backgroundColor: t.palette.background.default,
            backgroundImage: `radial-gradient(${alpha(t.palette.text.primary, 0.12)} 1px, transparent 1px)`,
            backgroundSize: "16px 16px",
          })}
        >
          {/* The root, a line down, and a bar across to the two branches. */}
          <Stack alignItems="center">
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={(t) => ({
                bgcolor: "background.paper",
                border: 2,
                borderColor: alpha(t.palette.primary.main, 0.6),
                borderRadius: 2,
                px: 2.5,
                py: 1.25,
                boxShadow: `0 0 0 4px ${alpha(t.palette.primary.main, 0.08)}`,
              })}
            >
              <Box sx={{ display: "flex", color: "primary.main" }}>
                <GlobeIcon size={20} />
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Approval hierarchy
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {region ? `Region ${region}` : "All regions"}
                </Typography>
              </Box>
            </Stack>
            <Box sx={{ width: 2, height: 20, bgcolor: "divider", display: { xs: "none", md: "block" } }} />
          </Stack>
          <Box
            sx={{
              position: "relative",
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              rowGap: 3,
              mt: { xs: 2, md: 0 },
            }}
          >
            <Box
              sx={{
                display: { xs: "none", md: "block" },
                position: "absolute",
                top: 0,
                left: "25%",
                right: "25%",
                borderTop: 2,
                borderColor: "divider",
              }}
            />
            {[
              {
                key: "chain",
                icon: <PercentIcon size={16} />,
                title: "Discount Approval Chain",
                subtitle: `In order, as far as the discount needs · ${d.chain.length} steps`,
                roles: d.chain,
                stepped: true,
              },
              {
                key: "others",
                icon: <UsersIcon size={16} />,
                title: "Other Approvers",
                subtitle: `When a quote needs them · ${d.others.length} roles`,
                roles: d.others,
                stepped: false,
              },
            ].map((b) => (
              <Stack key={b.key} sx={{ px: { md: 2 }, minWidth: 0 }} alignItems="center">
                <Box sx={{ width: 2, height: 20, bgcolor: "divider", display: { xs: "none", md: "block" } }} />
                <Box sx={{ width: "100%", maxWidth: 520 }}>
                  <BranchCard icon={b.icon} title={b.title} subtitle={b.subtitle} />
                  <Box role="list" aria-label={b.title} sx={{ pl: `${LINE_X}px` }}>
                    {b.roles.map((r, i) => (
                      <TreeItem key={r.role} indent={b.stepped ? i * STEP_INDENT : 0} last={b.stepped || i === b.roles.length - 1}>
                        <RoleCard role={r} region={region} step={b.stepped ? i + 1 : undefined} />
                      </TreeItem>
                    ))}
                  </Box>
                </Box>
              </Stack>
            ))}
          </Box>
        </Box>
      </Stack>
    );
  })();

  return (
    <Stack spacing={3} sx={{ maxWidth: 1200 }}>
      <PageHeader
        title="Approvers by Region"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshCwIcon size={14} />}
            disabled={directory.isFetching}
            onClick={() => void directory.refetch()}
          >
            Refresh
          </Button>
        }
      />
      <Typography variant="body2" color="text.secondary">
        Who holds each approval role in Asgardeo: the people approval emails go to. A &ldquo;By region&rdquo; role is
        approved only by its holders in the quote&apos;s region, so it lists them region by region. To change
        someone&apos;s role, update it in Asgardeo.
      </Typography>
      {body}
    </Stack>
  );
}
