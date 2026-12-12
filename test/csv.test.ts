// Bug 8: a client name or note starting with "=" (pasted from an email) ran as
// a formula when the CSV opened in Excel, and the export had no payment
// history at all.
import { test } from "node:test";
import assert from "node:assert/strict";
import { paymentsToCsv, projectsToCsv } from "@/lib/csv";
import { NAIRA, project } from "./helpers";

test("text that a spreadsheet would run as a formula is neutralised", () => {
  const csv = projectsToCsv(
    [project({ clientName: "=HYPERLINK(\"http://x.invalid\",\"Pay\")", notes: "+2348000000000", projectTitle: "@SUM(A1)", clientContact: "-1+1" })],
    NAIRA,
  );
  const row = csv.split("\r\n")[1];
  assert.ok(row.startsWith(`"'=HYPERLINK(""http://x.invalid"",""Pay"")"`), row);
  assert.match(row, /,'\+2348000000000$/);
  assert.match(row, /,'@SUM\(A1\),/);
  assert.match(row, /,'-1\+1,/);
});

test("negative balances stay numbers", () => {
  const csv = projectsToCsv([project({ totalFeeMinor: 100000, amountPaidMinor: 150000, balanceMinor: -50000 })], NAIRA);
  assert.match(csv.split("\r\n")[1], /,1000,1500,-500,/);
});

test("payments export lists every payment with its project", () => {
  const csv = paymentsToCsv(
    [
      project({
        clientName: "Client A",
        projectTitle: "Thesis",
        payments: [
          { id: "x1", amountMinor: 15000000, amountFmt: "", date: "2026-11-02", dateFmt: "", method: "Bank transfer", note: "Deposit" },
          { id: "x2", amountMinor: 5000050, amountFmt: "", date: "2026-12-01", dateFmt: "", method: "Cash", note: "=1+1" },
        ],
      }),
    ],
    NAIRA,
  );
  const lines = csv.split("\r\n");
  assert.equal(lines[0], "Client,Project title,Payment date,Amount,Method,Note");
  assert.equal(lines[1], "Client A,Thesis,2026-11-02,150000,Bank transfer,Deposit");
  assert.equal(lines[2], "Client A,Thesis,2026-12-01,50000.5,Cash,'=1+1");
});
