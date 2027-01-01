import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableFooter from "@mui/material/TableFooter";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Pencil, Plus, Trash } from "lucide-react";
import toast from "react-hot-toast";
import useAxiosSecure from "@/hooks/useAxiosSecure";
import useShop from "@/hooks/useShop";
import formatDate from "@/utils/formatDate";
import { formatPrice } from "@/utils/currency";

const CATEGORIES = ["Rent", "Salary", "Utility", "Transport", "Marketing", "Maintenance", "Other"];
const today = () => new Date().toISOString().slice(0, 10);

const Expenses = () => {
  const axiosSecure = useAxiosSecure();
  const { canEdit, canDelete } = useShop();
  const [form, setForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { data: expenses = [], refetch, isLoading } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => (await axiosSecure.get("/expenses")).data,
  });
  const total = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const thisMonth = expenses
    .filter((e) => {
      const d = new Date(e.date);
      const now = new Date();
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const save = async () => {
    try {
      const payload = { ...form, amount: Number(form.amount) };
      if (form._id) await axiosSecure.put(`/expenses/${form._id}`, payload);
      else await axiosSecure.post("/expenses", payload);
      toast.success("Expense saved.");
      setForm(null);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.error || "Could not save expense.");
    }
  };
  const remove = async () => {
    try {
      await axiosSecure.delete(`/expenses/${deleteTarget._id}`);
      toast.success("Expense deleted.");
      setDeleteTarget(null);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.error || "Could not delete expense.");
    }
  };

  return (
    <div>
      <Typography variant="h4" align="center" fontWeight={700} color="primary.main">
        Expenses
      </Typography>
      <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 1 }}>
        Track shop costs — rent, salary, utility — so Reports can show net profit.
      </Typography>
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mt: 3 }}>
        <Card variant="outlined" sx={{ flex: 1, minWidth: 200 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">This month</Typography>
            <Typography variant="h5" fontWeight={800}>{formatPrice(thisMonth)}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined" sx={{ flex: 1, minWidth: 200 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">All time</Typography>
            <Typography variant="h5" fontWeight={800}>{formatPrice(total)}</Typography>
          </CardContent>
        </Card>
        {canEdit && (
          <Button
            variant="contained"
            startIcon={<Plus className="h-4 w-4" />}
            onClick={() => setForm({ category: "Rent", amount: "", date: today(), note: "" })}
            sx={{ alignSelf: "center" }}
          >
            Add expense
          </Button>
        )}
      </Box>
      <TableContainer sx={{ mt: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell><TableCell>Category</TableCell>
              <TableCell>Note</TableCell><TableCell align="right">Amount</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} align="center">Loading…</TableCell></TableRow>
            ) : expenses.length === 0 ? (
              <TableRow><TableCell colSpan={5} align="center">No expenses yet. Add your first shop cost.</TableCell></TableRow>
            ) : expenses.map((expense) => (
              <TableRow key={expense._id}>
                <TableCell>{formatDate(expense.date)}</TableCell>
                <TableCell>{expense.category}</TableCell>
                <TableCell>{expense.note || "—"}</TableCell>
                <TableCell align="right" className="tabular-nums">{formatPrice(expense.amount)}</TableCell>
                <TableCell align="right">
                  {canEdit && (
                    <Button size="small" startIcon={<Pencil className="h-4 w-4" />}
                      onClick={() => setForm({ ...expense, date: String(expense.date).slice(0, 10) })}>
                      Edit
                    </Button>
                  )}
                  {canDelete && (
                    <Button size="small" color="error" startIcon={<Trash className="h-4 w-4" />}
                      onClick={() => setDeleteTarget(expense)}>
                      Delete
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3} sx={{ fontWeight: 700 }}>{expenses.length} expenses</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>{formatPrice(total)}</TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>

      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?._id ? "Edit expense" : "Add expense"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField select label="Category" value={form?.category || "Rent"}
              onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </TextField>
            <TextField label="Amount" type="number" value={form?.amount ?? ""}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
            <TextField label="Date" type="date" value={form?.date || today()}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }} />
            <TextField label="Note (optional)" value={form?.note || ""}
              onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={!form?.amount}>Save expense</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete expense?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleteTarget?.category} — {formatPrice(deleteTarget?.amount)} will be removed.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={remove}>Delete</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default Expenses;
