"use client";

import { Clock, Calendar, Coins, XCircle, TimerOff } from "lucide-react";
import MoneyCard, { MoneyGrid } from "./MoneyCard";

type CashflowProps = {
    dailyIncome: number;
    weeklyIncome: number;
    monthlyIncome: number;
    pendingIncome: number;
    cancelledIncome: number;
    cancelledCount: number;
    cancelledPaidIncome: number;
    cancelledPaidCount: number;
};

export default function CashflowDetails({
    dailyIncome,
    weeklyIncome,
    monthlyIncome,
    pendingIncome,
    cancelledIncome,
    cancelledCount,
    cancelledPaidIncome,
    cancelledPaidCount
}: CashflowProps) {
    return (
        <MoneyGrid>
            <MoneyCard icon={Clock} dot="bg-green-500" label="Últimas 24 horas" money={dailyIncome} />
            <MoneyCard icon={Calendar} dot="bg-blue-500" label="Últimos 7 dias" money={weeklyIncome} />
            <MoneyCard icon={Coins} dot="bg-purple-500" label="Últimos 30 dias" money={monthlyIncome} />
            <MoneyCard icon={Clock} dot="bg-amber-500" label="Por pagar" money={pendingIncome} />
            <MoneyCard icon={XCircle} dot="bg-red-500" label="Canceladas" money={cancelledPaidIncome}>
                <p>{cancelledPaidCount === 1 ? "1 reserva paga" : `${cancelledPaidCount} reservas pagas`}</p>
            </MoneyCard>
            <MoneyCard icon={TimerOff} dot="bg-gray-400" label="Expiradas" money={cancelledIncome}>
                <p>{cancelledCount === 1 ? "1 reserva não paga" : `${cancelledCount} reservas não pagas`}</p>
            </MoneyCard>
        </MoneyGrid>
    );
}
