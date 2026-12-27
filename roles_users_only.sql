DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `description` text,
  `is_system` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `roles_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'ADMIN','Full system administrator access',1,'2026-12-10 07:35:57.596'),(2,'MANAGER','Manager with assigned operational permissions',1,'2026-12-10 07:35:57.596'),(3,'EMPLOYEE','Employee with restricted access',1,'2026-12-10 07:35:57.596'),(4,'ACCOUNTANT','accountants manage',0,'2026-12-10 14:43:18.722'),(6,'MY','mu',0,'2026-12-18 14:46:03.486'),(7,'PURCHASE','ghj',0,'2026-12-22 20:32:17.600');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_return_items`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(150) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` text NOT NULL,
  `role_id` bigint NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `employee_code` varchar(50) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ACTIVE',
  `is_first_admin` tinyint(1) NOT NULL DEFAULT '0',
  `last_login_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `requested_role_id` bigint DEFAULT NULL,
  `approved_by` bigint DEFAULT NULL,
  `approved_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_employee_code_key` (`employee_code`),
  KEY `idx_users_requested_role` (`requested_role_id`),
  KEY `idx_users_status` (`status`),
  KEY `users_role_id_fkey` (`role_id`),
  KEY `users_approved_by_fkey` (`approved_by`),
  CONSTRAINT `users_approved_by_fkey` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`),
  CONSTRAINT `users_requested_role_id_fkey` FOREIGN KEY (`requested_role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_status_check` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'ACTIVE',_utf8mb4'INACTIVE',_utf8mb4'SUSPENDED',_utf8mb4'REJECTED')))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (2,'umer','umer@gmail.com','$2b$12$If1cV9JesDIsvSD2X/mHHu3YVHFfsxqLXxQr/gXNfj8xjl8Ytz3Gy',1,NULL,NULL,'ACTIVE',1,'2026-12-26 11:00:12.000','2026-12-10 07:48:12.911','2026-12-26 11:00:12.000',1,NULL,NULL),(3,'ali','ali@gmail.com','$2b$12$R.o/yh8HUVvhiwdWcqT8zumJVNIYWuEOeZQs/U9Blhesyu.BZfTf.',2,NULL,NULL,'ACTIVE',0,'2026-12-24 16:14:52.000','2026-12-10 11:05:02.004','2026-12-24 16:14:52.000',2,2,'2026-12-10 11:06:08.217'),(4,'rafeeq','rafeeq@gmail.com','$2b$12$TGa6MYONA0niakuqWNDcS.xj96XMaPcSsNVAzh4vN46S0sXIXWv6C',3,NULL,NULL,'ACTIVE',0,'2026-12-11 10:32:00.695','2026-12-10 14:48:25.681','2026-12-11 10:32:00.695',3,2,'2026-12-10 14:49:08.372'),(5,'bakir','bakir@gmail.com','$2b$12$FpSQB0nTFZOvl2oUbEhVRuIkeSeEe0q.kJPvFwVNBEfE21/4QM8u2',4,NULL,NULL,'ACTIVE',0,'2026-12-10 14:58:15.999','2026-12-10 14:57:21.729','2026-12-10 14:58:15.999',4,2,'2026-12-10 14:58:12.134'),(6,'rana','rana@gmail.com','$2b$12$s1DFAQK1FNoXEgqMNXK./.w9AnMIBRgTUDr2Ehm6BxUG4.mn08nle',3,NULL,NULL,'REJECTED',0,NULL,'2026-12-12 11:03:13.467','2026-12-12 11:16:42.000',NULL,NULL,NULL),(8,'rana','rana1@gmail.com','$2b$12$Vddti0w7cu8nJmZYO7VwneZtxTrXMH7V.P5U4pxggcHMwJp4lcera',3,NULL,NULL,'ACTIVE',0,'2026-12-12 11:09:32.000','2026-12-12 11:07:17.516','2026-12-12 11:16:42.000',NULL,2,'2026-12-12 11:07:40.000'),(9,'my','my@gmail.com','$2b$12$ev/9b7wt5ZuVXyV0IEj.uORCywsNEsiJHUFrWRiX7nyk29xfXF3cm',3,NULL,NULL,'ACTIVE',0,'2026-12-18 14:51:48.000','2026-12-18 14:47:03.020','2026-12-18 14:51:48.000',3,3,'2026-12-18 14:47:34.000'),(10,'shafiq','shafiq@gmail.com','$2b$12$t4kJIypkL5gs9jgMfiQ3JOeK4P9ifw5lrW/GGfgy10j/YKDK0U9/S',7,NULL,NULL,'ACTIVE',0,'2026-12-26 10:45:12.000','2026-12-22 20:39:10.789','2026-12-26 10:45:12.000',3,2,'2026-12-22 20:41:10.000');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_fitments`
--
