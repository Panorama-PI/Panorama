package com.panorama.cronjob;

import com.panorama.cronjob.service.CronService;

public class Main {
    public static void main(String[] args) {
        CronService cronService = new CronService();
        cronService.start();
    }
}
