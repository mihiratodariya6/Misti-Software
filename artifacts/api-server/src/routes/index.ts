import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import categoriesRouter from "./categories";
import customersRouter from "./customers";
import employeesRouter from "./employees";
import expensesRouter from "./expenses";
import salesRouter from "./sales";
import dashboardRouter from "./dashboard";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(categoriesRouter);
router.use(customersRouter);
router.use(employeesRouter);
router.use(expensesRouter);
router.use(salesRouter);
router.use(dashboardRouter);
router.use(aiRouter);

export default router;
