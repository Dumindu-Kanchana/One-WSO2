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

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ApprovalRemindersPage from "./ApprovalRemindersPage";

const setting = { data: undefined as unknown, error: null as unknown, isPending: true, isFetching: false, refetch: vi.fn() };
const save = {
  mutate: vi.fn(),
  reset: vi.fn(),
  isPending: false,
  error: null as unknown,
};

// Mocked so the page is tested without Asgardeo, the network or window.config.
vi.mock("@features/sales/cado2/admin/approval-reminders/api/useApprovalReminders", () => ({
  useApprovalReminders: () => setting,
  useSaveApprovalReminders: () => save,
}));

const base = { enabled: false, days: 2, emailsOn: true, configured: true, updatedByEmail: null, updatedAt: null };

beforeEach(() => {
  save.mutate.mockClear();
});

describe("ApprovalRemindersPage (D208)", () => {
  it("turns reminders on with the shown days", async () => {
    Object.assign(setting, { isPending: false, data: base });
    render(<ApprovalRemindersPage />);
    const toggle = screen.getByRole("switch", { name: "Send reminders to approvers" });
    expect(toggle).not.toBeChecked();
    expect(screen.getByRole("combobox", { name: "Remind after" })).toHaveAttribute("aria-disabled", "true");

    await userEvent.setup().click(toggle);
    expect(save.mutate).toHaveBeenCalledWith({ enabled: true, days: 2 }, expect.anything());
  });

  it("changes the days, and turns reminders off without days", async () => {
    const user = userEvent.setup();
    Object.assign(setting, {
      isPending: false,
      data: { ...base, enabled: true, days: 3, updatedByEmail: "admin@example.com", updatedAt: "2026-12-21T10:00:00Z" },
    });
    render(<ApprovalRemindersPage />);
    expect(screen.getByText("Last changed 21 Dec 2026 · admin@example.com")).toBeInTheDocument();
    expect(screen.getByText(/another one every 3 days until they approve or return/)).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Remind after" }));
    await user.click(within(screen.getByRole("listbox")).getByRole("option", { name: "5 days" }));
    expect(save.mutate).toHaveBeenCalledWith({ enabled: true, days: 5 }, expect.anything());

    await user.click(screen.getByRole("switch", { name: "Send reminders to approvers" }));
    expect(save.mutate).toHaveBeenLastCalledWith({ enabled: false, days: undefined }, expect.anything());
  });

  it("says when approval emails are off, or email can't be sent here", () => {
    Object.assign(setting, { isPending: false, data: { ...base, emailsOn: false } });
    const { unmount } = render(<ApprovalRemindersPage />);
    expect(screen.getByText(/Approval emails are off/)).toBeInTheDocument();
    unmount();

    Object.assign(setting, { isPending: false, data: { ...base, configured: false, emailsOn: false } });
    render(<ApprovalRemindersPage />);
    expect(screen.getByText(/isn.t set up in this environment/)).toBeInTheDocument();
    expect(screen.queryByText(/Approval emails are off/)).toBeNull();
  });
});
