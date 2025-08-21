# Market/environment simulator (MDP)
# Simulates a market environment using simplified logic for policy, pricing, events

class MarketSimulator:
    def __init__(self):
        self.state = {
            "price": 100.0,
            "competitor": False,
            "approval_status": "Pending"
        }

    def apply_event(self, event_type: str):
        if event_type == "Competitor Launch":
            self.state["competitor"] = True
            self.state["price"] *= 0.9
        elif event_type == "Approval Granted":
            self.state["approval_status"] = "Approved"
            self.state["price"] *= 1.1

        return self.state
