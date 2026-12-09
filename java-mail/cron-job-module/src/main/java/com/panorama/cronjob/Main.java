package com.panorama.cronjob;

import com.panorama.cronjob.service.CronService;

public class Main {
    public static void main(String[] args) {
        try {
            CronService cronService = new CronService();
            boolean sucesso = cronService.start();
            System.exit(sucesso ? 0 : 1);
        } catch (Exception e) {
            System.err.println("[ERROR] Falha crítica ao executar cron-job: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        }
    }
}
